import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { PaintGeometry } from '@/lib/data/paint-geometry';
import { excavatorPivot, excavatorProfile } from '@/lib/tools/excavator-training';
import { loaderPivot, loaderProfile } from '@/lib/tools/loader-training';
import type { Profile } from '@/lib/tools/yard-collision';

type XYZ = readonly [number, number, number];
type XY = readonly [number, number];
type Material = T.MeshStandardMaterial;

function bucketShell(bucket:T.Group, profile:Profile, width:number, skin:Material, edge:Material, opening:readonly number[]) {
  const outline = new T.Shape(profile.map(([x,y])=>new T.Vector2(x,y)));
  const plate = new T.ExtrudeGeometry(outline,{depth:.045,bevelEnabled:false});
  for(const z of [-width/2,width/2-.045]){
    const mesh = new T.Mesh(plate,skin);
    mesh.position.z=z;
    mesh.castShadow=mesh.receiveShadow=true;
    bucket.add(mesh);
  }
  for(let i=0;i<profile.length;i++){
    if(opening.includes(i))continue;
    const [x,y]=profile[i],[u,v]=profile[(i+1)%profile.length];
    const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([
      x,y,-width/2, u,v,-width/2, u,v,width/2,
      x,y,-width/2, u,v,width/2, x,y,width/2,
    ],3));
    geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,i===2?edge:skin);
    mesh.castShadow=mesh.receiveShadow=true;
    bucket.add(mesh);
  }
}

function buildRig(colors: Record<string,string>) {
  const root = new T.Group();
  let parent: T.Group = root;
  const panels = new Map<string,Material>();
  const rubber = new T.MeshStandardMaterial({color:0x252a27,roughness:.92});
  const iron = new T.MeshStandardMaterial({color:0x384240,roughness:.6,metalness:.36,side:T.DoubleSide});
  const steel = new T.MeshStandardMaterial({color:0xa5ada9,roughness:.33,metalness:.67,side:T.DoubleSide});
  const glass = new T.MeshStandardMaterial({color:0x36596a,roughness:.23,metalness:.39,side:T.DoubleSide});
  const lights = new T.MeshStandardMaterial({color:0xfff5cc,emissive:0xffde99,emissiveIntensity:.22,roughness:.35});
  const red = new T.MeshStandardMaterial({color:0xa82e21,emissive:0x681d12,emissiveIntensity:.23});
  const amber = new T.MeshStandardMaterial({color:0xfb9e3c,emissive:0xd36e18,emissiveIntensity:.27});
  function panel(key:string) {
    let finish = panels.get(key);
    if (!finish) {
      finish = new T.MeshStandardMaterial({color:colors[key]??'#c7a64f',roughness:.48,metalness:.19,side:T.DoubleSide});
      finish.name=key;
      panels.set(key,finish);
    }
    return finish;
  }
  function mesh(geometry:T.BufferGeometry,finish:Material,position:XYZ=[0,0,0]) {
    const m=new T.Mesh(geometry,finish);
    m.position.set(...position);m.castShadow=true;m.receiveShadow=true;parent.add(m);
    return m;
  }
  function group(draw:()=>void) {
    const node = new T.Group();
    const previous = parent;
    previous.add(node);
    parent = node;
    draw();
    parent = previous;
    return node;
  }
  function box(size:XYZ,at:XYZ,finish:Material,bevel=0) {
    return mesh(bevel ? new RoundedBoxGeometry(...size,1,bevel) : new T.BoxGeometry(...size),finish,at);
  }
  function prism(profile:readonly XY[],width:number,finish:Material,lateral=0,bevel=.025) {
    const shape=new T.Shape(profile.map(([x,y])=>new T.Vector2(x,y)));
    const geometry=new T.ExtrudeGeometry(shape,{depth:width,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,steps:1});
    geometry.translate(0,0,lateral-width/2);
    return mesh(geometry,finish);
  }
  function rod(a:XYZ,b:XYZ,r:number,finish:Material,r2=r,segments=10) {
    const start=new T.Vector3(...a),end=new T.Vector3(...b), delta=end.clone().sub(start);
    const m=mesh(new T.CylinderGeometry(r2,r,delta.length(),segments),finish);
    m.position.copy(start).lerp(end,.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
    return m;
  }
  function axle(x:number,y:number,z:number,r:number,d:number,finish:Material,steps=20) {
    return mesh(new T.CylinderGeometry(r,r,d,steps).rotateX(Math.PI/2),finish,[x,y,z]);
  }
  function rail(points:XYZ[],r=.035,finish=steel) {
    for(let i=1;i<points.length;i++)rod(points[i-1],points[i],r,finish);
  }
  function hydraulic(a:XYZ,b:XYZ,r=.10) {
    const m=a.map((v,i)=>v+(b[i]-v)*.56) as unknown as XYZ;
    rod(a,m,r,iron); rod(m,b,r*.54,steel);
  }
  function cylinder(mount:T.Group,radius:number) {
    const barrel = mesh(new T.CylinderGeometry(radius,radius,1,10),iron);
    const shaftRadius = radius*.54;
    const shaft = mesh(new T.CylinderGeometry(shaftRadius,shaftRadius,1,10),steel);
    mount.add(barrel,shaft);
    const axis = new T.Vector3(0,1,0), direction = new T.Vector3();
    return (start:T.Vector3,end:T.Vector3) => {
      direction.subVectors(end,start);
      const length=direction.length();
      barrel.position.copy(start).lerp(end,.29);
      shaft.position.copy(start).lerp(end,.79);
      barrel.quaternion.setFromUnitVectors(axis,direction.normalize());
      shaft.quaternion.copy(barrel.quaternion);
      barrel.scale.y=length*.58;
      shaft.scale.y=length*.42;
    };
  }
  function wheel(x:number,z:number,r:number,d:number,rim:Material,cap:Material=steel,side=Math.sign(z)) {
    const y=r+.012;
    const profile=[new T.Vector2(r*.48,-d*.49),new T.Vector2(r*.87,-d*.50),new T.Vector2(r*.97,-d*.34),new T.Vector2(r,-d*.16),
      new T.Vector2(r,d*.16),new T.Vector2(r*.97,d*.34),new T.Vector2(r*.87,d*.50),new T.Vector2(r*.48,d*.49),new T.Vector2(r*.48,-d*.49)];
    mesh(new T.LatheGeometry(profile,24).rotateX(Math.PI/2),rubber,[x,y,z]);
    axle(x,y,z,r*.49,d*.99,rim);
    const face=z+side*d*.51;
    axle(x,y,face,r*.235,.07,cap);
    const lugGeometry=new T.BoxGeometry(r*.19,.055,d*.43);
    for(let i=0;i<24;i++){
      const angle=2*Math.PI*i/24;
      for(const offset of [-1,1]){
        const a=angle+offset*.043;
        const lug=mesh(lugGeometry,iron,[x+Math.sin(a)*r,y+Math.cos(a)*r,z+offset*d*.224]);
        lug.rotation.set(0,offset*.34,-a,'ZXY');
      }
    }
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      axle(x+Math.cos(a)*r*.34,y+Math.sin(a)*r*.34,face,r*.043,.038,steel,6);
    }
  }
  function tracks(track:number, width:number, roller:number, count:number, spacing:number, frame:Material, rim:Material) {
    const reach=(count-1)*spacing/2, y=roller+.09;
    for(const z of [-track,track]){
      box([reach*2+.43,roller*.98,width*.84],[0,y,z],frame,.075);
      const side=Math.sign(z);
      for(let i=0;i<count;i++){
        const x=-reach+i*spacing, large=i===0||i===count-1;
        const r=large?roller:roller*.69;
        axle(x,large?y:y-.10,z,r,width*.93,iron);
        axle(x,large?y:y-.10,z+side*width*.46,r*.78,.1,rim);
        axle(x,large?y:y-.10,z+side*width*.51,r*.28,.05,steel,8);
      }
      const shoe=new T.BoxGeometry(.182,.088,width*1.08);
      const pitch=2*reach/Math.ceil(2*reach/.196);
      for(let x=-reach;x<=reach+.01;x+=pitch)for(const h of [y-roller,y+roller]){
        mesh(shoe,rubber,[x,h,z]);
        box([.041,.023,width*.95],[x,h+.045,z],iron);
      }
      for(const side of [-1,1])for(let i=1;i<9;i++){
        const a=Math.PI*i/9;
        const pad=mesh(shoe,rubber,[side*(reach+Math.sin(a)*roller),y+Math.cos(a)*roller,z]);
        pad.rotation.z=-a*side;
      }
    }
  }
  function cab(cx:number,base:number,halfL:number,halfW:number,height:number,color:Material,roof:Material=color) {
    const bottom=base+height*.29,top=base+height*.98;
    const nose=cx+halfL,tail=cx-halfL,upperNose=nose-halfL*.26, upperTail=tail+halfL*.13;
    box([halfL*2,.26,halfW*2],[cx,base+.13,0],color,.065);
    box([upperNose-upperTail+.15,.105,halfW*2+.12],[(upperNose+upperTail)/2,top,0],roof,.042);
    for(const z of [-halfW,halfW]){
      prism([[tail+.015,bottom],[nose-.045,bottom],[upperNose-.025,top-.048],[upperTail+.045,top-.048]],.022,glass,z,0);
      rail([[tail,bottom,z],[upperTail,top,z]],.046,color);
      rail([[nose,bottom,z],[upperNose,top,z]],.044,color);
      rod([cx-.05,bottom,z],[cx-.095,top,z],.027,color);
      box([halfL*1.85,.07,.051],[cx,bottom,z],color,.012);
      box([.15,.043,.045],[cx+.03,bottom-.075,z*1.03],iron,.009);
      rail([[nose-.09,bottom+.075,z*1.07],[nose+.18,bottom+.09,z*1.20],[nose+.20,bottom+.37,z*1.21]],.025,iron);
      box([.115,.25,.045],[nose+.20,bottom+.29,z*1.23],iron,.012);
    }
    for(const [bottomX,topX] of [[nose,upperNose],[tail,upperTail]]){
      const material=glass;
      const face = new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([
        bottomX,bottom,-halfW, bottomX,bottom,halfW, topX,top-.05,halfW,
        bottomX,bottom,-halfW, topX,top-.05,halfW, topX,top-.05,-halfW,
      ],3));
      face.computeVertexNormals();mesh(face,material);
    }
    rod([nose-.10,bottom+.06,0],[nose-.18,bottom+height*.48,halfW*.28],.017,iron);
  }
  function grille(x:number,y:number,w:number,h:number) {
    box([.074,h,w],[x,y,0],rubber,.018);
    for(let i=0;i<8;i++)box([.086,.019,w*.92],[x+.009,y-h*.39+i*h*.112,0],steel);
  }
  function sideVents(x:number,y:number,z:number,count=8) {
    for(let i=0;i<count;i++)box([.052,.19,.027],[x+i*.11,y,z],rubber,.006);
  }
  function step(x:number,y:number,z:number,w:number) {
    box([w,.058,.34],[x,y,z],iron,.015);
    for(let i=-2;i<=2;i++)box([.02,.012,.27],[x+i*w*.155,y+.036,z],steel);
  }
  function sheet(vertices:XYZ[],finish:Material) {
    const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
    const indices=[];
    for(let i=1;i<vertices.length-1;i++)indices.push(0,i,i+1);
    g.setIndex(indices);g.computeVertexNormals();
    return mesh(g,finish);
  }
  return {root,panels,panel,group,mesh,box,prism,rod,axle,rail,hydraulic,cylinder,wheel,tracks,cab,grille,sideVents,step,sheet,rubber,iron,steel,glass,lights,red,amber};
}
type Rig = ReturnType<typeof buildRig>;

function excavator(r:Rig,spec:PaintGeometry['excavator'],width=spec.bucket.width) {
  const {box,panel,iron,steel,prism,tracks,cab,step,rod,rail,sideVents,amber,group,axle,cylinder}=r;
  const house=panel('house'),hood=panel('hood'),weight=panel('counterweight'),arm=panel('arm');
  const deck=spec.wheels.radius*2+.44;
  tracks(spec.tracks.x,spec.wheels.width,spec.wheels.radius,spec.tracks.road_wheels,spec.tracks.wheel_spacing,panel('undercarriage'),panel('track_wheels'));
  box([3.72,.31,1.92],[0,deck-.22,0],panel('undercarriage'),.10);
  rod([0,deck-.12,0],[0,deck+.06,0],.94,iron,.88,24);

  const turret=group(()=>{
    prism([[-3.1,deck+.12],[-2.95,deck+.95],[-2.55,deck+1.3],[.75,deck+1.3],[1.06,deck+.24]],spec.house[0]*2*.88,house);
    prism([[-3.26,deck+.24],[-3.31,deck+.75],[-3.1,deck+1.14],[-2.55,deck+1.15],[-2.48,deck+.15]],2.33,weight);
    box([2.32,.17,1.22],[-1.66,deck+1.37,-.30],hood,.065);
    box([1.97,.32,.11],[-1.55,deck+.96,-1.22],hood,.025);
    sideVents(-2.48,deck+.95,-1.30,13);
    group(()=>cab(.05,deck+.32,.72,.52,1.80,house)).position.z=.67;
    step(.28,deck-.17,1.36,.57);
    rail([[-2.63,deck+1.39,-1.14],[-2.63,deck+1.78,-1.14],[-.80,deck+1.78,-1.14],[-.80,deck+1.39,-1.14]],.036,iron);
    rod([-1.34,deck+1.38,-.64],[-1.34,deck+1.79,-.64],.062,iron);
    box([.18,.17,.17],[-.56,deck+2.52,.84],amber,.038);
  });

  const length=spec.boom, reach=spec.stick;
  const boom=group(()=>{
    prism([[-.25,-.22],[length*.44,-.10],[length*.72,.28],[length-.16,-.15],
      [length+.16,.12],[length*.71,.85],[length*.40,.50],[-.22,.24]],.59,arm);
    rail([[.15,.28,-.35],[length*.43,.52,-.35],[length*.72,.87,-.35],[length,.23,-.35]],.025,iron);
    axle(0,0,0,.145,.72,steel,12);
    axle(length,0,0,.145,.65,steel,12);
  });
  turret.add(boom);
  const stick=group(()=>{
    prism([[-.23,-.16],[reach-.10,-.11],[reach+.15,.08],[.07,.26]],.39,arm,0,.036);
    axle(reach,0,0,.134,.48,steel,12);
    rod([Math.max(.25,reach-spec.thumb*.67),-.25,0],[reach+.16,-.42,0],.14,panel('thumb'),.085,6);
  });
  boom.add(stick);
  stick.position.x=length;
  const bucket=new T.Group();
  stick.add(bucket);
  bucket.position.x=reach;
  bucketShell(bucket,excavatorProfile,width,panel('bucket'),steel,[0,1,2]);
  const tooth = new T.Shape([
    new T.Vector2(.79,-.095),new T.Vector2(1.08,-.10),new T.Vector2(.92,.10),new T.Vector2(.76,.14),
  ]);
  const widthRatio=width/spec.bucket.width;
  const toothWidth=spec.bucket.tooth_width*widthRatio;
  const toothGeometry = new T.ExtrudeGeometry(tooth,{depth:toothWidth,bevelEnabled:false});
  for(let i=0;i<spec.bucket.teeth;i++){
    const tip=new T.Mesh(toothGeometry,steel);
    tip.position.z=(i-(spec.bucket.teeth-1)/2)*spec.bucket.tooth_pitch*widthRatio-toothWidth/2;
    tip.castShadow=tip.receiveShadow=true;
    bucket.add(tip);
  }

  const boomCylinder=cylinder(turret,.108),stickCylinder=cylinder(turret,.084);
  const start=new T.Vector3(),end=new T.Vector3();
  function move(yaw:number,pivot:XYZ,boomPitch:number,stickPitch:number,bucketPitch:number) {
    turret.rotation.y=-yaw;
    boom.position.set(...pivot);
    boom.rotation.z=boomPitch;
    stick.rotation.z=stickPitch-boomPitch;
    bucket.rotation.z=bucketPitch-stickPitch;
    start.set(pivot[0]-.19,pivot[1]-.27,pivot[2]-.38);
    end.set(pivot[0]+length*.57*Math.cos(boomPitch)+.23*Math.sin(boomPitch),
      pivot[1]+length*.57*Math.sin(boomPitch)-.23*Math.cos(boomPitch),pivot[2]-.38);
    boomCylinder(start,end);
    start.set(pivot[0]+length*.80*Math.cos(boomPitch)-.48*Math.sin(boomPitch),
      pivot[1]+length*.80*Math.sin(boomPitch)+.48*Math.cos(boomPitch),pivot[2]+.27);
    end.set(pivot[0]+length*Math.cos(boomPitch)+reach*.46*Math.cos(stickPitch),
      pivot[1]+length*Math.sin(boomPitch)+reach*.46*Math.sin(stickPitch),pivot[2]+.27);
    stickCylinder(start,end);
  }
  return {bucket,move};
}

function dozer(r:Rig,spec:PaintGeometry['dozer']) {
  const {box,panel,iron,steel,prism,tracks,cab,rail,rod,sheet,grille,sideVents,hydraulic}=r;
  tracks(spec.tracks.x,spec.wheels.width,spec.wheels.radius,spec.tracks.road_wheels,spec.tracks.wheel_spacing,panel('track_frames'),panel('track_wheels'));
  const hood=panel('hood'), fender=panel('fenders'), rear=panel('rear'), frame=panel('push_frame');
  box([spec.body[2]*2,.51,spec.body[0]*2],[0,1.07,0],iron,.085);
  prism([[-.88,1.32],[2.03,1.29],[2.03,2.14],[1.70,2.34],[-.69,2.31],[-.88,2.05]],1.80,hood);
  grille(2.04,1.79,1.39,.63);
  box([.17,.86,1.95],[-1.89,1.31,0],rear,.072);
  for(const z of [-1.11,1.11]){
    box([3.42,.12,.72],[-.13,1.22,z],fender,.045);
    sideVents(.34,1.94,z*.821,12);
    rail([[-1.75,1.27,z],[-1.75,1.70,z],[-.85,1.70,z]],.03,iron);
    hydraulic([.69,1.35,z],[2.65,.82,z],.113);
    prism([[.54,.75],[2.81,.67],[3.20,.62],[3.19,.48],[2.76,.43],[.54,.53]],.17,frame,z);
  }
  cab(-.89,1.27,.82,.78,1.67,panel('cab'),panel('roof'));
  rod([.18,2.27,-.58],[.18,2.93,-.58],.083,iron);
  const w=spec.blade.width,h=spec.blade.height, front=3.42, blade=panel('blade');
  const tiers=[[front,.08],[front-.18,.08+h*.31],[front-.25,.08+h*.70],[front-.04,.08+h]];
  for(let i=0;i<tiers.length-1;i++){
    const [x,y]=tiers[i],[u,v]=tiers[i+1];
    sheet([[x,y,-w/2],[x,y,w/2],[u,v,w/2],[u,v,-w/2]],blade);
  }
  box([.14,.11,w],[front,.101,0],steel,.018);
  for(const z of [-w/2+.04,w/2-.04])prism([[front,.09],[front+.19,.13],[front+.17,.83],[front-.04,.08+h],[front-.30,.62]],.12,blade,z);
  for(const z of [-1.32,-.62,.62,1.32])hydraulic([2.62,.55,z],[front-.20,.91,z],.076);
}

function loader(r:Rig,spec:PaintGeometry['loader']) {
  const {box,panel,steel,prism,cab,grille,wheel,step,rod,rail,sideVents,lights,group,cylinder,axle}=r;
  const body=panel('body'), arm=panel('arm'), fenders=panel('fenders'), rims=panel('rims'), skin=panel('bucket');
  const {radius,width,track}=spec.wheels, center=track/2, length=spec.arm;
  const frontAxle=spec.front[2]*1.22, rearAxle=-spec.rear[2]*.83;
  const wheels:T.Group[]=[];
  function axleAndFenders(x:number) {
    for(const z of [-center,center]){
      const assembly=group(()=>wheel(0,0,radius,width,rims,steel,Math.sign(z)));
      wheels.push(assembly);
      // Build around the axle before adding wheel travel in the articulated scene.
      for(const part of assembly.children)part.position.y-=radius+.012;
      assembly.position.set(x,radius+.012,z);
      prism([[x-radius*.86,radius*1.58],[x-radius*.66,radius*1.98],[x+radius*.60,radius*1.98],[x+radius*.86,radius*1.56]],
        width*.88,fenders,z,.042);
    }
  }

  const rear=group(()=>{
    box([spec.rear[2]*1.55,.50,1.85],[rearAxle*.69,1.14,0],body,.088);
    prism([[rearAxle-1.41,1.24],[rearAxle-1.47,2.09],[rearAxle-.38,2.32],[-.49,2.14],[-.46,1.15]],2.06,body);
    box([.27,.56,2.13],[rearAxle-1.45,1.48,0],body,.070);
    grille(rearAxle-1.60,1.86,1.51,.44);
    axleJoint(r,0,1.12);
    cab(-.77,1.69,.79,.67,1.63,body);
    axleAndFenders(rearAxle);
    for(const z of [-center,center]){
      sideVents(rearAxle-1.07,1.91,Math.sign(z)*1.07,9);
      step(-.48,1.0,z*1.21,.48);step(-.48,.73,z*1.23,.40);
      rail([[-.26,1.15,z*1.22],[-.26,2.08,z*1.18],[.04,2.08,z*1.18]],.026,steel);
    }
  });
  const front=group(()=>{
    box([1.79,.50,1.65],[frontAxle*.68,1.24,0],body,.08);
    axleAndFenders(frontAxle);
    for(const z of [-center,center])box([.13,.16,.28],[frontAxle+.73,1.94,z*.80],lights,.034);
  });
  const lift=group(()=>{
    for(const z of [-center*.57,center*.57]){
      prism([[-.10,-.16],[.12,.20],[length*.65,.14],[length+.13,.06],[length+.13,-.11],
        [length*.88,-.20],[length*.59,-.19],[.03,-.23]],.25,arm,z,.040);
    }
    axle(0,0,0,.14,1.67,steel);
    rod([length*.70,-.01,-.77],[length*.70,-.01,.77],.12,arm);
    axle(length,0,0,.115,1.48,steel);
  });
  front.add(lift);
  lift.position.set(loaderPivot.x,loaderPivot.y,0);
  const lip=spec.bucket.lip_z, halfWidth=spec.bucket.half_width;
  const bucket=group(()=>{
    for(let i=0;i<5;i++){
      const z=halfWidth*2*((i+.5)/5-.5);
      prism([[lip-.21,-.021],[lip+.044,-.021],[lip+.044,.037],[lip-.2,.075]],halfWidth*.16,steel,z,0);
    }
    box([.11,.049,halfWidth*2],[lip-.02,.006,0],steel);
  });
  bucketShell(bucket,loaderProfile(lip),halfWidth*2,skin,steel,[2,3,4]);
  lift.add(bucket);
  bucket.position.x=length;
  const cylinders=[cylinder(front,.115),cylinder(front,.115),cylinder(front,.15)];
  const start=new T.Vector3(),end=new T.Vector3();
  function move(x:number,z:number,rearYaw:number,frontYaw:number,liftPitch:number,bucketPitch:number,travel:number) {
    r.root.position.set(x,0,z);
    rear.rotation.y=-rearYaw;
    front.rotation.y=-frontYaw;
    lift.rotation.z=liftPitch;
    bucket.rotation.z=bucketPitch-liftPitch;
    for(const wheel of wheels)wheel.rotation.z=-travel/radius;
    for(let i=0;i<cylinders.length;i++){
      const side=i===2?0:(i===0?-.59:.59);
      const attach=length*(i===2?.87:.69);
      start.set(.80,i===2?1.52:1.09,side);
      end.set(loaderPivot.x+Math.cos(liftPitch)*attach,loaderPivot.y+Math.sin(liftPitch)*attach,side);
      cylinders[i](start,end);
    }
  }
  return {bucket,move};
}

function axleJoint(r:Rig,x:number,y:number) {
  r.rod([x,y-.33,0],[x,y+.34,0],.24,r.iron,.21,14);
  r.box([.64,.21,.54],[x,y,0],r.steel,.037);
  for(const z of [-.55,.55]) r.hydraulic([x-.64,y,z],[x+.63,y,z],.075);
}
function hauler(r:Rig,spec:PaintGeometry['hauler']) {
  const {box,panel,prism,sheet,steel,grille,sideVents,wheel,cab,rail,rod,step,hydraulic,lights,red}=r;
  const body=panel('body'),frame=panel('frame'), bed=panel('bed'), rims=panel('rims'), mudguards=panel('mudguards');
  const {radius,width,track}=spec.wheels;
  const front=2.28,rear1=spec.wheels.mid_axle_z-1.94,rear2=spec.wheels.rear_axle_z-1.94;
  box([spec.front[2]*2,.44,1.64],[1.75,1.12,0],frame,.09);
  box([spec.rear[2]*2,.43,1.43],[-2.12,1.12,0],frame,.09);
  axleJoint(r,.1,1.12);
  prism([[1.40,1.46],[3.64,1.43],[3.65,2.18],[3.29,2.47],[2.04,2.38],[1.54,2.10]],2.05,body);
  grille(3.67,1.92,1.55,.62);
  box([.19,.25,2.2],[3.73,1.12,0],frame,.051);
  cab(1.63,1.65,spec.cab[2],spec.cab[0],1.58,body);
  for(const z of [-track/2,track/2]){
    for(const x of [front,rear1,rear2])wheel(x,z,radius,width,rims);
    step(1.29,1.08,z*1.16,.50);
    step(1.29,.79,z*1.22,.43);
    rail([[1.02,1.14,z*1.14],[1.02,2.00,z*1.14],[1.31,2.00,z*1.07]],.034,steel);
    sideVents(2.81,1.97,Math.sign(z)*1.04,6);
    box([.12,.15,.32],[3.718,2.20,z*.78],lights,.023);
    box([3.31,.14,.64],[(rear1+rear2)/2,1.75,z*1.04],mudguards,.057);
    box([.16,.58,.62],[rear2-.80,.96,z*1.04],mudguards,.029);
    box([.10,.16,.34],[rear2-.89,1.05,z*1.04],red,.018);
    hydraulic([-2.34,1.35,z*.46],[-1.19,2.0,z*.46],.131);
  }
  const frontBed=.46, rearBed=frontBed-spec.bed.front_z+spec.bed.lip_z;
  const floor=1.70,top=floor+spec.bed.rail_y, railW=spec.bed.rail_half_width, lowW=spec.bed.floor_half_width;
  const apron=rearBed+.74;
  box([frontBed-apron,.115,lowW*2],[ (frontBed+apron)/2,floor,0],bed,.028);
  for(const side of [-1,1]){
    const u=side*lowW,v=side*railW;
    sheet([[frontBed,floor,u],[apron,floor,u],[rearBed,floor+.29,side*.93],[rearBed,top-.12,v],[frontBed+.22,top,v]],bed);
    rod([rearBed,top-.12,v],[frontBed+.22,top,v],.056,bed);
    rod([apron,floor,u],[rearBed,floor+.29,side*.93],.055,bed);
    for(let i=1;i<=5;i++){
      const x=rearBed+(frontBed-rearBed)*i/6;
      rod([x,top-.039,v+side*.027],[x-.22,floor+.15,u+side*.085],.05,bed);
    }
  }
  sheet([[frontBed,floor,-lowW],[frontBed,floor,lowW],[frontBed+.22,top,railW],[frontBed+.22,top,-railW]],bed);
  sheet([[apron,floor,-lowW],[apron,floor,lowW],[rearBed,floor+.29,.93],[rearBed,floor+.29,-.93]],bed);
  box([.40,.095,railW*2.05],[frontBed+.10,top+.015,0],bed,.031);
}

function roller(r:Rig,spec:PaintGeometry['roller']) {
  const {box,panel,iron,steel,prism,wheel,axle,cab,grille,sideVents,step,rail,rod,lights,amber}=r;
  const body=panel('body'), bumper=panel('bumper'), frame=panel('frame');
  const radius=spec.drum.radius, wheels=spec.wheels;
  const drumX=spec.front[2]*1.32, rearX=-spec.rear[2]*.91;
  const drumW=spec.drum.width, drum=panel('drum');
  box([2.02,.55,1.43],[-1.08,1.12,0],frame,.062);
  prism([[rearX-1.10,1.28],[rearX-1.08,1.86],[rearX-.82,2.04],[-.55,2.04],[-.33,1.76],[-.29,1.26]],1.93,body);
  grille(rearX-1.11,1.65,1.32,.47);
  axleJoint(r,.045,1.10);
  axle(drumX,radius,0,radius-.026,drumW,drum,32);
  for(const side of [-1,1]){
    const z=side*(drumW*.5+.016);
    axle(drumX,radius,z,radius*.86,.035,drum,28);
    axle(drumX,radius,z+side*.04,radius*.34,.068,iron,18);
    axle(drumX,radius,z+side*.09,radius*.155,.084,steel,12);
    prism([[.34,.99],[drumX-.48,1.12],[drumX+.58,1.08],[drumX+.70,.88],[drumX+.62,.55],[.46,.57]],.17,frame,z+side*.097);
    wheel(rearX,side*wheels.track/2,wheels.radius,wheels.width,panel('rims'));
    sideVents(-1.93,1.65,side*.98,7);
    box([.125,.164,.25],[drumX+.66,.98,z*.76],lights,.025);
  }
  const ladder=panel('ladder');
  cab(-.33,1.62,.70,.62,1.65,body,panel('roof'));
  for(const [i,y] of [.44,.71,.98,1.24].entries())step(-.37+i*.015,y,1.04,.43);
  for(const x of [-.63,-.10])rail([[x,.38,.98],[x,1.65,1.0],[x,2.03,.84]],.03,ladder);
  rod([-.24,3.21,.45],[-.24,3.38,.45],.065,amber,.06,12);
  box([.22,.20,drumW+ .45],[drumX+.72,.74,0],bumper,.05);
  box([.19,.20,1.96],[rearX-1.05,1.11,0],bumper,.062);
  box([.12,.07,drumW],[drumX+.72,.51,0],steel,.018);
}

function pickup(r:Rig,spec:PaintGeometry['pickup']) {
  const {panel,box,prism,cab,grille,wheel,rail,rod,iron,lights,red,glass}=r;
  const {front_axle_z: front, rear_axle_z: rear, radius, width, track}=spec.wheels;
  const cabPaint=panel('cab'),hood=panel('hood'),bed=panel('bed'),rack=panel('rack'),bumper=panel('bumpers');
  box([spec.chassis[2]*1.96,.24,1.65],[0,.58,0],iron,.054);
  prism([[front-.62,.74],[front+1.00,.74],[front+.87,1.29],[front+.55,1.40],[front-.65,1.38],[front-.82,1.1]],
    spec.hood[0]*1.69,hood,0,.060);
  grille(front+1.04,1.00,1.54,.36);
  cab(.53,.78,spec.cab[2]*1.54,spec.cab[0]*.93,1.43,cabPaint);
  box([1.13,.70,1.65],[.50,1.1,0],cabPaint,.050);
  const tail=rear-1.41;
  box([1.67,.105,1.74],[tail+.87,.78,0],bed,.035);
  box([.092,.46,1.81],[tail+.022,.98,0],bed,.026);
  box([.116,.46,1.70],[tail+1.71,.98,0],bed,.026);
  for(const side of [-1,1]){
    const z=side*(track/2), outside=side*.915;
    box([1.73,.46,.12],[tail+.89,1.01,outside],bed,.042);
    for(const [x,key] of [[front,'front_fenders'],[rear,'rear_fenders']] as const){
      const pts:XY[]=[[x-.93,.71],[x-.82,1.16],[x-.49,1.39],[x+.49,1.39],[x+.83,1.15],[x+.92,.70],
        [x+.57,.70],[x+.49,1.01],[x+.22,1.13],[x-.25,1.13],[x-.50,.99],[x-.60,.70]];
      prism(pts,.26,panel(key),outside,.031);
      wheel(x,z,radius,width,panel('rims'),panel('hub_caps'));
    }
    box([1.30,.077,.053],[.46,1.11,outside*1.10],panel('stripe'),.012);
    box([.14,.19,.29],[front+1.035,1.21,z],lights,.041);
    box([.09,.21,.21],[tail-.025,1.12,outside*.90],red,.031);
    box([1.34,.075,.30],[.41,.51,outside*1.14],iron,.023);
    rail([[tail+1.42,1.19,outside*.90],[tail+1.43,2.21,outside*.90],[tail+.69,1.18,outside*.90]],.046,rack);
    box([.064,.33,.21],[1.39,1.63,outside*1.12],glass,.021);
  }
  for(let i=0;i<3;i++)rod([tail+1.42,1.63+i*.23,-.83],[tail+1.42,1.63+i*.23,.83],.037,rack);
  box([.25,.23,2.00],[front+1.05,.65,0],bumper,.050);
  box([.24,.22,1.94],[tail-.08,.62,0],bumper,.052);
  box([.43,.13,.42],[tail-.16,.49,0],iron,.036);
}

export function makePaintMachine(machine: string, spec: PaintGeometry, colors: Record<string,string>) {
  const rig=buildRig(colors);
  switch(machine) {
    case 'crawler-dozer': dozer(rig,spec.dozer); break;
    case 'large-wheel-loader':
      loader(rig,spec.loader).move(0,0,0,0,T.MathUtils.degToRad(-28),0,0);
      break;
    case 'articulated-hauler': hauler(rig,spec.hauler); break;
    case 'single-drum-roller': roller(rig,spec.roller); break;
    case 'dirt-bike': {
      const {base,radius:y,width}=spec.bike;
      const {mesh,axle,rod,rail,box,prism,iron,rubber,steel,panel}=rig;
      const frame=panel('frame'),guard=panel('guards');
      const x=base/2;
      for(const sign of [-1,1]){
        const cx=sign*x;
        mesh(new T.TorusGeometry(y-width/2,width/2,12,48),rubber,[cx,y,0]);
        mesh(new T.TorusGeometry(y-width,.012,8,36),steel,[cx,y,0]);
        axle(cx,y,0,.057,.14,iron);
        axle(cx,y,.054,.115,.008,steel);
        for(let i=0;i<32;i++){
          const a=i*Math.PI/16,dx=Math.cos(a),dy=Math.sin(a);
          rod([cx,y,i%2?.04:-.04],[cx+(y-width)*dx,y+(y-width)*dy,0],.003,steel);
          box([.04,.028,width*.8],[cx+dx*y,y+dy*y,0],rubber).rotation.z=a;
        }
        const z=sign*.086;
        rod([x,y,z],[.39,1.08,z],.023,steel);
        rod([x,y,z],[.55,.72,z],.035,iron);
        rod([-x,y,z],[-.17,.44,z],.036,steel);
        rail([[-.7,.85,z],[-.18,.46,z],[.13,.39,z],[.38,.93,z],[-.7,.85,z]],.024,frame);
        rod([.39,1.06,0],[.31,1.17,sign*.36],.022,steel);
        rod([.31,1.17,sign*.26],[.31,1.17,sign*.41],.026,rubber);
      }
      box([.32,.24,.25],[0,.56,0],iron,.045);
      for(let i=0;i<6;i++)box([.19,.014,.23],[.06,.64+i*.029,0],steel);
      rod([-.26,.63,.14],[-.71,.8,.14],.049,steel);
      prism([[-.5,.8],[-.29,.64],[.21,.68],[.36,.94],[.13,1.01],[-.16,.91]],.28,panel('body'),0,.015);
      prism([[-.76,.92],[-.51,.96],[.03,.92],[-.05,.86],[-.59,.86]],.23,rubber,0,.012);
      prism([[-.97,.97],[-.46,.9],[-.5,.85],[-.95,.93]],.18,guard,0,.008);
      prism([[.36,.8],[.7,.85],[.97,.8],[.79,.8],[.41,.75]],.17,guard,0,.008);
      box([.05,.24,.23],[.49,.95,0],panel('body'),.016).rotation.z=.35;
      break;
    }
    case 'pickup-truck': pickup(rig,spec.pickup); break;
    default:
      excavator(rig,spec.excavator).move(0,[.54,spec.excavator.wheels.radius*2+1.14,-.22],
        Math.atan2(.66,.72),Math.atan2(-.96,.28),T.MathUtils.degToRad(-122));
  }
  return rig;
}

export function makePracticeExcavator(spec:PaintGeometry['excavator'],colors:Record<string,string>,width:number) {
  const rig=buildRig(colors);
  const model=excavator(rig,spec,width);
  return {
    root:rig.root,
    bucket:model.bucket,
    move(yaw:number,boomPitch:number,stickPitch:number,bucketPitch:number) {
      model.move(yaw,[excavatorPivot.x,excavatorPivot.y,0],boomPitch,stickPitch,bucketPitch);
    },
  };
}

export function makePracticeLoader(spec:PaintGeometry['loader'],colors:Record<string,string>) {
  const rig=buildRig(colors);
  return {root:rig.root,...loader(rig,spec)};
}
