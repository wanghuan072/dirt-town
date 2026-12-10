import * as T from 'three';
import { armPoints, excavatorBucketVolume, startPose, hopper, stockpile, targetVolume, truckBed, type ArmConfig, type Exercise, type Pose } from '@/lib/tools/excavator-training';
import { createSoilEffects } from './soil-effects';
import { makePracticeExcavator } from './paint-machines';
import type { PaintGeometry } from '@/lib/data/paint-geometry';
import { panels } from '@/lib/data/paint';
import { groundSurface, terrainHeight, truckParts, type CuttableSoil } from '@/lib/tools/yard-collision';

const unitBox = () => new T.BoxGeometry(1,1,1);
export const material = (color:number) => new T.MeshStandardMaterial({color,roughness:.88});

export function box(parent:T.Object3D, color:T.Material, x:number,y:number,z:number,w:number,h:number,d:number, geometry:T.BufferGeometry=unitBox()) {
  const part=new T.Mesh(geometry,color);
  part.position.set(x,y,z);
  part.scale.set(w,h,d);
  part.castShadow=true;
  part.receiveShadow=true;
  parent.add(part);
  return part;
}

function randomSource(seed:number) {
  return () => {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  };
}

function groundHeight(x:number,z:number) {
  return terrainHeight(x,z)+.05;
}

function gravelTexture() {
  const side = 128;
  const pixels = new Uint8Array(side * side * 4);
  const random = randomSource(6301);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const i = (y * side + x) * 4;
    const grain = random();
    const fleck = grain < .055 ? -48 : 0;
    const shade = 219 + grain * 29 + fleck + 6 * Math.cos(x * .31 + y * .19);
    pixels[i] = pixels[i + 1] = pixels[i + 2] = shade;
    pixels[i + 3] = 255;
  }
  const texture = new T.DataTexture(pixels, side, side);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.repeat.set(62, 62);
  texture.needsUpdate = true;
  return texture;
}

function terrain(scene:T.Scene) {
  const geo=new T.PlaneGeometry(150,150,125,125).rotateX(-Math.PI/2);
  const random=randomSource(525);
  const heights=geo.attributes.position;
  const colors=[];
  const ground=new T.Color();
  for(let i=0;i<heights.count;i++){
    const x=heights.getX(i),z=heights.getZ(i);
    const y=groundHeight(x,z);
    heights.setY(i,y-.05);
    const dirt=Math.hypot((x-3)*.9,z-3)<12.8+2*Math.sin(x*.41)*Math.cos(z*.39);
    const road=Math.abs(z-7.5+.28*x-.016*x*x);
    const drivingLane=x<3&&road<2.2;
    ground.setHex(dirt||drivingLane?0xaf7850:0x718a43);
    const rut=drivingLane&&Math.abs(road-1.18)<.38;
    ground.multiplyScalar((rut?.66:.85)+random()*.24+.09*Math.sin(x*1.7+z*.86));
    colors.push(ground.r,ground.g,ground.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const land=new T.Mesh(geo,new T.MeshStandardMaterial({map:gravelTexture(),vertexColors:true,flatShading:true,roughness:1}));
  land.receiveShadow=true;
  scene.add(land);

  const cliff = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), material(0xffffff), 18);
  const outcrop = new T.Object3D();
  const cliffTint = new T.Color();
  for (let i = 0; i < 18; i++) {
    const x = -14 + i * 1.45;
    const z = -12.6 + Math.sin(i * .61) * 1.8;
    const height = 2 + random() * 3.6;
    outcrop.position.set(x, groundHeight(x, z) + height * .42, z);
    outcrop.rotation.set(.35 * random(), random(), -.18 + random() * .4);
    outcrop.scale.set(2.3 + random(), height, 2.1 + random());
    outcrop.updateMatrix();
    cliff.setMatrixAt(i, outcrop.matrix);
    cliff.setColorAt(i, cliffTint.setHex(i % 3 === 0 ? 0xa29378 : 0x7d786c).multiplyScalar(.87 + random() * .25));
  }
  cliff.receiveShadow = true;
  scene.add(cliff);

  const trunk=new T.InstancedMesh(new T.CylinderGeometry(.10,.19,2.0,6),material(0x6d4531),104);
  const needles = new T.ConeGeometry(1,2.4,8);
  const branches = needles.attributes.position;
  for (let i = 0; i < branches.count; i++) {
    const angle = Math.atan2(branches.getZ(i), branches.getX(i));
    branches.setY(i, branches.getY(i) + .19 * Math.cos(angle * 4) * (branches.getY(i) < 0 ? 1 : 0));
  }
  needles.computeVertexNormals();
  const crown=new T.InstancedMesh(needles,material(0xffffff),416);
  const stamp=new T.Object3D();
  const tint=new T.Color();
  for(let i=0;i<104;i++){
    const azimuth=random()*Math.PI*2;
    const radius=16+random()*47;
    const x=3+Math.cos(azimuth)*radius;
    const z=3+Math.sin(azimuth)*radius;
    const y=groundHeight(x,z);
    const scale=.63+random()*1.45;
    stamp.position.set(x,y+scale,z);
    stamp.scale.setScalar(scale);
    stamp.rotation.y=azimuth;
    stamp.updateMatrix();
    trunk.setMatrixAt(i,stamp.matrix);
    for(let level=0;level<4;level++){
      const spread=(1.32-level*.265)*scale;
      stamp.position.set(x,y+(1.67+level*.71)*scale,z);
      stamp.scale.set(spread,scale,spread);
      stamp.rotation.y=azimuth+level*.4;
      stamp.updateMatrix();
      crown.setMatrixAt(i*4+level,stamp.matrix);
      tint.setHex([0x234834,0x30583a,0x3f6941,0x608747][level]).multiplyScalar(.74+random()*.43);
      crown.setColorAt(i*4+level,tint);
    }
  }
  scene.add(trunk,crown);

  const stones=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),material(0xffffff),130);
  for(let i=0;i<130;i++){
    const azimuth=random()*Math.PI*2;
    const radius=5+random()*39;
    const x=3+radius*Math.cos(azimuth),z=3+radius*Math.sin(azimuth);
    const outside=radius>14;
    const size=outside?.22+random()*1.6:.07+random()*.15;
    stamp.position.set(x,groundHeight(x,z)+size*.24-.06,z);
    stamp.scale.set(size,size*.57,size*.82);
    stamp.rotation.y=azimuth;
    stamp.updateMatrix();
    stones.setMatrixAt(i,stamp.matrix);
    tint.setHex(outside?0x8e8b7e:0xae8356).multiplyScalar(.72+random()*.44);
    stones.setColorAt(i,tint);
  }
  stones.receiveShadow=true;
  scene.add(stones);

  const fence = new T.Group();
  const wood = material(0x765338);
  for (let x = -5; x <= 8; x += 2.6) {
    box(fence, wood, x, .63, -5.6, .15, 1.25, .17);
    if (x > -5) for (const y of [.45, .94]) box(fence, wood, x - 1.3, y, -5.63, 2.6, .12, .10);
  }
  scene.add(fence);

  const chalk = material(0xd9c6a1), amber = material(0xc88737), charcoal = material(0x30332b);
  for (const [x, z] of [[-3.7, 10.8], [3.05, 10.65], [10.7, -1.7], [8.1, -2.3]]) {
    const peg = new T.Group();
    peg.position.set(x, groundHeight(x, z), z);
    box(peg, charcoal, 0, .045, 0, .28, .09, .28);
    box(peg, amber, 0, .34, 0, .11, .67, .11);
    box(peg, chalk, 0, .54, 0, .113, .10, .113);
    scene.add(peg);
  }

  const grassGeometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([
    -.08,0,0, .025,0,0, -.12,.3,.02,
    -.01,0,.035, .085,0,.035, .13,.25,.09,
    0,0,.03, .07,0,.07, .035,.37,-.01,
  ], 3));
  grassGeometry.computeVertexNormals();
  const grass = new T.InstancedMesh(grassGeometry, new T.MeshStandardMaterial({color: 0xffffff, side: T.DoubleSide, roughness: 1}), 190);
  for (let i = 0; i < grass.count; i++) {
    const angle = random() * Math.PI * 2, radius = 12.1 + random() * 11;
    const x = 3 + radius * Math.cos(angle), z = 3 + radius * Math.sin(angle);
    stamp.position.set(x, groundHeight(x,z) - .04, z);
    stamp.rotation.y = angle * 3;
    stamp.scale.setScalar(.64 + random() * 1.25);
    stamp.updateMatrix();
    grass.setMatrixAt(i, stamp.matrix);
    grass.setColorAt(i, tint.setHex(0x72874f).multiplyScalar(.7 + random() * .49));
  }
  scene.add(grass);
}

function clouds(scene: T.Scene) {
  const shape = new T.IcosahedronGeometry(1, 2);
  const white = new T.MeshBasicMaterial({ color: 0xf5f4e8 });
  for (const [x, y, z] of [[-48, 15, -38], [-13, 14, -52], [27, 15, -61], [-48, 13, 10]]) {
    const start = new T.Vector3(x, y, z);
    for (let i = 0; i < 4; i++) {
      const cloud = new T.Mesh(shape, white);
      cloud.position.copy(start).add(new T.Vector3(i * 3.2, Math.sin(i) * 1.35, i * .6));
      cloud.scale.set(4.4, 1.12 + Math.sin(i) * .77, 2.8);
      scene.add(cloud);
    }
  }
}

export function soilMound(parent:T.Object3D,x:number,z:number,radius:number,height:number) {
  const geometry=new T.CylinderGeometry(radius*.32,radius,height,11,2);
  const vertices=geometry.attributes.position;
  const random=randomSource(714);
  for(let i=0;i<vertices.count;i++){
    const angle=Math.atan2(vertices.getZ(i),vertices.getX(i));
    const variation=.92+.13*Math.cos(angle*3)+.055*Math.sin(angle*5);
    vertices.setXYZ(i,vertices.getX(i)*variation,vertices.getY(i)+Math.sin(angle*4)*.055,vertices.getZ(i)*variation);
  }
  geometry.computeVertexNormals();
  const soil=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0x94562e,flatShading:true,roughness:1}));
  soil.position.set(x,height*.5,z);
  soil.rotation.y=random();
  soil.castShadow=true;
  soil.receiveShadow=true;
  parent.add(soil);
  return soil;
}

function makeStockpile(scene: T.Scene) {
  const geometry = new T.PlaneGeometry(5.04,5.04,42,42).rotateX(-Math.PI / 2);
  const vertices = geometry.attributes.position;
  const colors = new T.Float32BufferAttribute(new Float32Array(vertices.count * 3), 3);
  geometry.setAttribute('color', colors);
  const pile = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  pile.position.set(stockpile.x, 0, stockpile.z);
  pile.castShadow = pile.receiveShadow = true;
  scene.add(pile);
  const tone = new T.Color(), cutTone = new T.Color(0x794329);
  return (heightAt: CuttableSoil['heightAt']) => {
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i), z = vertices.getZ(i);
      const height = heightAt(x + stockpile.x, z + stockpile.z);
      vertices.setY(i, height <= .001 ? -.061 : height);
      tone.setHex(0xac754b).lerp(cutTone, Math.min(1,height));
      tone.multiplyScalar(.86 + .17 * Math.sin(x * 47 + z * 25) ** 2);
      colors.setXYZ(i, tone.r, tone.g, tone.b);
    }
    vertices.needsUpdate = colors.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  };
}

function makeHauler(scene:T.Scene) {
  const truck=new T.Group();
  truck.position.set(hopper.x,0,hopper.z);
  scene.add(truck);
  const steel=material(0x424b46), frame=material(0x252b28);
  const enamel=material(0x9b7934),glass=material(0x486972),rim=material(0x817354);
  box(truck,frame,-.75,.58,0,5.5,.34,1.65);
  box(truck,enamel,-3.1,1.16,0,1.42,1.1,1.64);
  box(truck,glass,-3.10,1.47,0,1.1,.46,1.67);
  box(truck,enamel,-3.1,1.76,0,1.55,.13,1.78);
  box(truck,frame,-3.91,1.04,0,.22,.34,1.72);
  box(truck,steel,-3.94,1.2,0,.13,.21,.94);
  const lamp = material(0xdad7b6);
  for (const z of [-.62,.62]) box(truck,lamp,-4.015,1.13,z,.032,.12,.22);
  const tyreGeometry=new T.CylinderGeometry(.53,.53,.33,14).rotateX(Math.PI/2);
  const hubGeometry=new T.CylinderGeometry(.24,.24,.37,12).rotateX(Math.PI/2);
  for(const x of [-2.7,-.2,1.1])for(const side of [-1,1]){
    const tyre=new T.Mesh(tyreGeometry,frame), hub=new T.Mesh(hubGeometry,rim);
    tyre.position.set(x,.54,side*.9);
    hub.position.copy(tyre.position);
    tyre.castShadow=true;
    truck.add(tyre,hub);
  }
  for(const [x,y,z,w,h,d] of truckParts.slice(0,5))box(truck,steel,x,y,z,w,h,d);
  for(const side of [-1,1]){
    for(const x of [-1.1,-.4,.4,1.1])box(truck,enamel,x,1.27,side*1.22,.11,.53,.13);
  }
  const pile=soilMound(truck,0,0,1,.43);
  pile.position.y=1.24;
  pile.scale.z=.9;
  return { truck, pile };
}

function machine(scene:T.Scene, config:ArmConfig, geometry:PaintGeometry['excavator']) {
  const model=makePracticeExcavator(
    {...geometry,boom:config.boom_length,stick:config.stick_length},panels.excavator,armPoints(config,startPose).hull.width,
  );
  scene.add(model.root);
  const bucketSoil=soilMound(model.bucket,.31,0,.32,.32);
  bucketSoil.position.y=.12;
  const tip=new T.Vector3();
  return {
    tip,
    update(config:ArmConfig,pose:Pose,load:number){
      const points=armPoints(config,pose);
      tip.copy(points.tip);
      model.move(points.hull.yaw,T.MathUtils.degToRad(pose.boom),T.MathUtils.degToRad(pose.boom-pose.stick),points.hull.pitch);
      bucketSoil.visible=load>.012;
      bucketSoil.scale.set(1,Math.max(.08,load),1);
    },
  };
}

type YardRig<State> = { tip: T.Vector3; update(state: State, load: number): void };
type SoilFlow = {
  bearing: number; spilled: number; target: 'stockpile' | 'truck';
  discharge: { x: number; z: number; vx: number; vz: number };
};

export function disposeTrainingScene(scene: T.Scene) {
  const geometries = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  const textures = new Set<T.Texture>();
  scene.traverse((object) => {
    if (object instanceof T.Mesh || object instanceof T.Line || object instanceof T.Sprite) {
      if (!(object instanceof T.Sprite)) geometries.add(object.geometry);
      const assigned = Array.isArray(object.material) ? object.material : [object.material];
      assigned.forEach((value) => materials.add(value));
    }
    if (object instanceof T.InstancedMesh) object.dispose();
    if (object instanceof T.DirectionalLight) object.shadow.dispose();
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((value) => {
    if ((value instanceof T.MeshStandardMaterial || value instanceof T.SpriteMaterial) && value.map) textures.add(value.map);
    value.dispose();
  });
  textures.forEach((texture) => texture.dispose());
}

export function createTrainingYard(pile:CuttableSoil,config:ArmConfig,geometry:PaintGeometry['excavator']) {
  const yard = createMaterialYard((scene): YardRig<{config: ArmConfig; pose: Pose}> => {
    const excavator = machine(scene,config,geometry);
    return { tip: excavator.tip, update: ({ config, pose }, load) => excavator.update(config, pose, load) };
  }, excavatorBucketVolume, targetVolume, pile);
  return {
    scene: yard.scene,
    update(config: ArmConfig, pose: Pose, exercise: Exercise, ready: boolean, tick: number, reset: number, digging: boolean) {
      const {tip,hull}=armPoints(config,pose);
      return yard.update({ config, pose }, exercise, ready, tick, reset, {
        bearing:hull.yaw, spilled:0, target:exercise.bucket&&!digging?'truck':'stockpile',
        discharge:{x:tip.x,z:tip.z,vx:0,vz:0},
      });
    },
  };
}

export function createMaterialYard<State>(makeRig: (scene: T.Scene) => YardRig<State>, bucketCapacity:number, goal:number, soilField:CuttableSoil) {
  const scene=new T.Scene();
  scene.background=new T.Color(0x8ab6cf);
  scene.fog=new T.Fog(0xb1c7cc,25,87);
  scene.add(new T.HemisphereLight(0xe1efff,0x83664a,1.82));
  const sun=new T.DirectionalLight(0xffd49a,3.1);
  sun.position.set(-10,14,7);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.5,far:42});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.033;
  scene.add(sun);
  terrain(scene);
  clouds(scene);
  const updateStockpile = makeStockpile(scene);
  const { truck, pile: hauled } = makeHauler(scene);
  const rig=makeRig(scene);
  const markerMaterial=new T.MeshBasicMaterial({color:0xffcf64,side:T.DoubleSide,transparent:true,opacity:.82});
  const marker=new T.Mesh(new T.RingGeometry(1.43,1.52,40).rotateX(-Math.PI/2),markerMaterial);
  scene.add(marker);
  const bedOutline = new T.LineLoop(new T.BufferGeometry().setFromPoints([
    new T.Vector3(-1.33,0,-.99), new T.Vector3(1.33,0,-.99), new T.Vector3(1.33,0,.99), new T.Vector3(-1.33,0,.99),
  ]), new T.LineBasicMaterial({ color: 0xffcf64, transparent: true, opacity: .87 }));
  scene.add(bedOutline);
  const effects = createSoilEffects(scene, randomSource(7781));
  let lastReset = 0, load = 0, delivered = 0, previousTick = 0;
  let stockRevision = -1, lastRemoved = 0, lastSpilled = 0, lastDelivered = 0, lastDust = -Infinity;
  let cutGrains = 0, dumpGrains = 0, spillGrains = 0;
  let spillSite = -1;
  const deposits = Array.from({ length: 14 }, () => {
    const mound = soilMound(scene, 0, 0, .82, .42);
    mound.visible = false;
    return { mound, volume: 0 };
  });
  const emission = new T.Vector3();
  const random = randomSource(1502);

  return {scene, update(state:State,exercise:Exercise,ready:boolean,tick:number,reset:number,flow:SoilFlow){
    const dt = previousTick ? Math.min(.10, tick - previousTick) : 1 / 60;
    previousTick = tick;
    const unloaded = exercise.bucket === 0;
    if (lastReset !== reset) {
      effects.reset();
      load = delivered = 0;
      lastReset = reset;
      lastRemoved = lastSpilled = lastDelivered = cutGrains = dumpGrains = spillGrains = 0;
      lastDust = -Infinity;
      stockRevision = -1;
      spillSite = -1;
      for (const spot of deposits) { spot.mound.visible = false; spot.volume = 0; }
    }
    const targetLoad = exercise.bucket / bucketCapacity;
    const targetDelivered = exercise.delivered / goal;
    load = T.MathUtils.damp(load, targetLoad, unloaded ? 8 : 11, dt);
    rig.update(state,load);
    const tip = rig.tip;
    const cut = Math.max(0, soilField.removed - lastRemoved);
    const dumped = Math.max(0, exercise.delivered - lastDelivered);
    const spilled = Math.max(0, flow.spilled - lastSpilled);
    lastRemoved = soilField.removed;
    lastDelivered = exercise.delivered;
    lastSpilled = flow.spilled;
    cutGrains += cut * 103;
    dumpGrains += dumped * 124;
    spillGrains += spilled * 110;
    const emitClods = (quantity: number, width: number, toTruck: boolean, falling: boolean) => {
      const count = Math.min(24, Math.floor(quantity));
      for (let n = 0; n < count; n++) {
        const lateral = (random() - .5) * width;
        emission.set(tip.x - Math.sin(flow.bearing) * lateral,
          toTruck ? Math.max(truckBed.rim + .035, tip.y) : tip.y + .025,
          tip.z + Math.cos(flow.bearing) * lateral);
        effects.emit(emission, 1, toTruck, falling ? .74 : 1.21, falling, falling ? flow.discharge : undefined);
      }
      return quantity - count;
    };
    if (cutGrains >= 1) cutGrains = emitClods(cutGrains, bucketCapacity > 1 ? 2.14 : .91, false, false);
    if (dumpGrains >= 1) dumpGrains = emitClods(dumpGrains, .84, true, true);
    if (spilled > 0) {
      spillGrains = emitClods(spillGrains, 1.2, false, true);
      const { x, z } = flow.discharge;
      const previous = deposits[spillSite % deposits.length];
      if (!previous || Math.hypot(x - previous.mound.position.x, z - previous.mound.position.z) > .78) {
        spillSite++;
        const spot = deposits[spillSite % deposits.length];
        spot.volume = 0;
        spot.mound.position.set(x, groundHeight(x, z) + .02, z);
      }
      const spot = deposits[spillSite % deposits.length];
      spot.volume += spilled;
      spot.mound.visible = spot.volume > .018;
      const spread = Math.min(1.18, Math.cbrt(spot.volume) * 1.05);
      spot.mound.scale.set(spread, spread * .43, spread);
      spot.mound.position.y = groundHeight(spot.mound.position.x, spot.mound.position.z) + spread * .09;
    }
    if (cut > .002 && tick - lastDust > .14) { effects.puff(tip, .30); lastDust = tick; }
    if (soilField.revision !== stockRevision) {
      updateStockpile(soilField.heightAt);
      stockRevision = soilField.revision;
    }
    const { active, bedImpact } = effects.update(dt, delivered, (x,z) => Math.max(groundSurface(x,z),soilField.heightAt(x,z)));
    delivered = T.MathUtils.damp(delivered, targetDelivered, 4.7, dt);
    hauled.visible=delivered>.008;
    hauled.scale.set(1.12, .23+.63*delivered,.90);
    truck.position.y = -.036 * bedImpact;
    const hauling = flow.target === 'truck';
    marker.position.set(stockpile.x,.032,stockpile.z);
    markerMaterial.color.setHex(ready?0xa2ef9c:0xffcf64);
    marker.visible=!hauling && exercise.delivered<goal-.0001;
    bedOutline.position.set(hopper.x,1.50+truck.position.y,hopper.z);
    bedOutline.material.color.copy(markerMaterial.color);
    bedOutline.visible=hauling && exercise.delivered<goal-.0001;
    return active || dumpGrains >= 1 || cutGrains >= 1 || Math.abs(load-targetLoad) > .006 || Math.abs(delivered-targetDelivered) > .002 || bedImpact > .006;
  }};
}
