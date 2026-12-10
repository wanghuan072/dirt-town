'use client';

import { useEffect,useRef,useState } from 'react';
import { Download, Minus, Plus } from 'lucide-react';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { PaintGeometry } from '@/lib/data/paint-geometry';
import { downloadBlob } from '@/lib/browser/files';
import styles from '@/style/page/tools/paint.module.css';
import { makePaintMachine } from './paint-machines';

type View = 'Perspective' | 'Side' | 'Rear';
type StudioApi = { camera(view: View): void; zoom(factor: number): void; capture(): void };
const angles: Record<View, readonly [number,number,number]> = {
  Perspective: [.64,.38,1.09], Side: [0,.14,1.22], Rear: [-1.07,.35,.78],
};

function dispose(group:T.Object3D) {
  const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
  group.traverse(object=>{
    if(object instanceof T.Mesh){
      geometries.add(object.geometry);
      for(const mat of Array.isArray(object.material)?object.material:[object.material])materials.add(mat);
    }
  });
  geometries.forEach(g=>g.dispose());
  materials.forEach(m=>m.dispose());
}

export default function PaintStudio({ machine, title, geometry, colors, onPanel }: {
  machine:string; title:string; geometry:PaintGeometry; colors:Record<string,string>; onPanel:(key:string)=>void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const api = useRef<StudioApi|null>(null);
  const repaint = useRef<((colors:Record<string,string>)=>void)|null>(null);
  const latestColors = useRef(colors);
  const pick = useRef(onPanel);
  const [view,setView] = useState<View>('Perspective');
  const [unavailable,setUnavailable] = useState(false);
  const [message,setMessage] = useState('');

  useEffect(()=>{latestColors.current=colors;repaint.current?.(colors);},[colors]);
  useEffect(()=>{pick.current=onPanel;},[onPanel]);
  useEffect(()=>{
    const target=canvas.current;
    if(!target || unavailable)return;
    let renderer:T.WebGLRenderer;
    try{renderer=new T.WebGLRenderer({canvas:target,antialias:true,alpha:false});}
    catch{queueMicrotask(()=>setUnavailable(true));return;}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.65));
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=.91;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    const scene=new T.Scene();
    scene.background=new T.Color('#24322e');
    scene.fog=new T.Fog('#24322e',16,63);
    const pmrem=new T.PMREMGenerator(renderer);
    const room=new RoomEnvironment();
    const environment=pmrem.fromScene(room,.055);
    scene.environment=environment.texture;
    scene.environmentIntensity=.52;
    room.dispose();
    scene.add(new T.HemisphereLight('#f5f4e9','#78867b',1.17));
    const key=new T.DirectionalLight('#ffe7c4',2.64);
    key.position.set(8,12,8);
    key.castShadow=true;
    key.shadow.mapSize.set(1536,1536);
    Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.5,far:32});
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.normalBias=.018;
    scene.add(key);
    const rim=new T.DirectionalLight('#91b8d7',2.22);
    rim.position.set(-7,6,-6);
    scene.add(rim);
    const fill=new T.DirectionalLight('#e6ecd7',.84);
    fill.position.set(-5,4,10);
    scene.add(fill);

    const rig=makePaintMachine(machine,geometry,latestColors.current);
    const bounds=new T.Box3().setFromObject(rig.root);
    const center=bounds.getCenter(new T.Vector3());
    const size=bounds.getSize(new T.Vector3());
    rig.root.position.set(-center.x,-bounds.min.y,-center.z);
    scene.add(rig.root);
    const floor=new T.Mesh(new T.PlaneGeometry(130,130),new T.MeshStandardMaterial({color:0x263632,roughness:.94}));
    floor.rotation.x=-Math.PI/2;floor.position.y=-.13;floor.receiveShadow=true;scene.add(floor);
    const deckRadius=Math.max(size.x,size.z)*.58;
    const deck=new T.Mesh(new T.CylinderGeometry(deckRadius,deckRadius+.18,.15,64),new T.MeshStandardMaterial({color:0x3d4c47,roughness:.83,metalness:.13}));
    deck.position.y=-.077;deck.receiveShadow=true;scene.add(deck);
    const ring=new T.Mesh(new T.RingGeometry(deckRadius-.11,deckRadius-.085,64).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x859281,side:T.DoubleSide}));
    ring.position.y=.002;scene.add(ring);

    const camera=new T.PerspectiveCamera(40,1,.07,140);
    const orbit=new OrbitControls(camera,target);
    orbit.enableDamping=true;orbit.enablePan=false;orbit.maxPolarAngle=Math.PI*.495;
    const focus=new T.Vector3(0,size.y*.46,0);
    const corners=[-size.x/2,size.x/2].flatMap(x=>[0,size.y].flatMap(y=>[-size.z/2,size.z/2].map(z=>new T.Vector3(x,y,z).sub(focus))));
    const worldUp=new T.Vector3(0,1,0);
    let aspect=1,autoFit=0,redraw=true;
    function fitDistance(direction:T.Vector3) {
      const right=new T.Vector3().crossVectors(worldUp,direction).normalize();
      const up=new T.Vector3().crossVectors(direction,right);
      const vertical=Math.tan(T.MathUtils.degToRad(camera.fov*.5));
      return Math.max(...corners.map(point=>point.dot(direction) + 1.20*Math.max(
        Math.abs(point.dot(right))/(vertical*aspect),Math.abs(point.dot(up))/vertical,
      )));
    }
    function render() { renderer.render(scene,camera); }
    function cameraPreset(next:View) {
      const direction=new T.Vector3(...angles[next]).normalize();
      autoFit=fitDistance(direction);
      orbit.target.copy(focus);
      camera.position.copy(focus).addScaledVector(direction,autoFit);
      orbit.minDistance=autoFit*.36;orbit.maxDistance=autoFit*2.1;
      orbit.update();
      redraw=true;
    }
    function capture() {
      render();
      target!.toBlob(blob=>{
        if(!blob){setMessage('Image export was unavailable.');return;}
        downloadBlob(machine+'-paint-preview.png',blob);
        setMessage('3D preview downloaded.');
      },'image/png');
    }
    api.current={camera:cameraPreset,zoom(factor){
      const offset=camera.position.clone().sub(orbit.target);
      offset.setLength(T.MathUtils.clamp(offset.length()*factor,orbit.minDistance,orbit.maxDistance));
      camera.position.copy(orbit.target).add(offset);
      orbit.update();
      redraw=true;
    },capture};
    repaint.current=next=>{
      for(const [name,finish] of rig.panels)if(next[name])finish.color.set(next[name]);
      redraw=true;
    };
    cameraPreset('Perspective');
    const sizeObserver=new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect;
      if(!width||!height)return;
      aspect=width/height;
      camera.aspect=aspect;
      camera.fov=aspect<1?50:40;
      camera.updateProjectionMatrix();
      const direction=camera.position.clone().sub(orbit.target).normalize();
      const distance=fitDistance(direction);
      camera.position.sub(orbit.target).multiplyScalar(distance/autoFit).add(orbit.target);
      autoFit=distance;
      orbit.minDistance=autoFit*.36;orbit.maxDistance=autoFit*2.1;
      orbit.update();renderer.setSize(width,height,false);redraw=true;
    });
    sizeObserver.observe(target);
    const intersection=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting){renderer.setAnimationLoop(null);return;}
      redraw=true;
      renderer.setAnimationLoop(()=>{
        const moved=orbit.update();
        if(redraw||moved){redraw=false;render();}
      });
    });
    intersection.observe(target);
    const raycaster=new T.Raycaster();
    const down=new T.Vector2();
    const meshes:T.Mesh[]=[];
    const finishes=new Set(rig.panels.values());
    rig.root.traverse(object=>{if(object instanceof T.Mesh)meshes.push(object);});
    function pointerDown(event:PointerEvent){down.set(event.clientX,event.clientY);}
    function pointerUp(event:PointerEvent){
      if(event.button!==0 || down.distanceTo(new T.Vector2(event.clientX,event.clientY))>5)return;
      const bounds=target!.getBoundingClientRect();
      raycaster.setFromCamera(new T.Vector2(
        (event.clientX-bounds.left)/bounds.width*2-1,1-(event.clientY-bounds.top)/bounds.height*2,
      ),camera);
      const hit=raycaster.intersectObjects(meshes,false)[0]?.object;
      if(hit instanceof T.Mesh && finishes.has(hit.material))pick.current(hit.material.name);
    }
    function loss(event:Event){event.preventDefault();setUnavailable(true);}
    target.addEventListener('pointerdown',pointerDown);
    target.addEventListener('pointerup',pointerUp);
    target.addEventListener('webglcontextlost',loss);
    return ()=>{
      api.current=null;repaint.current=null;
      sizeObserver.disconnect();intersection.disconnect();
      target.removeEventListener('pointerdown',pointerDown);
      target.removeEventListener('pointerup',pointerUp);
      target.removeEventListener('webglcontextlost',loss);
      renderer.setAnimationLoop(null);orbit.dispose();key.shadow.dispose();
      dispose(scene);environment.dispose();pmrem.dispose();renderer.dispose();
    };
  },[machine,geometry,unavailable]);

  if(unavailable)return <div className={styles.stagePlaceholder} role="status">This browser could not open the 3D preview. Paint settings are still available.</div>;
  return <>
    <div className={styles.stage}>
      <canvas ref={canvas} className={styles.canvas} role="img" aria-label={title+' 3D paint preview'}/>
      <div className={styles.views} role="group" aria-label="Model views">
        {Object.keys(angles).map(name=><button key={name} type="button" aria-pressed={view===name} onClick={()=>{
          setView(name as View);api.current?.camera(name as View);
        }}>{name}</button>)}
      </div>
      <div className={styles.zoom} role="group" aria-label="Model zoom">
        <button type="button" aria-label="Zoom in" onClick={()=>api.current?.zoom(.85)}><Plus size={17}/></button>
        <button type="button" aria-label="Zoom out" onClick={()=>api.current?.zoom(1.18)}><Minus size={17}/></button>
      </div>
    </div>
    <div className={styles.stageFooter}>
      <p>Drag to rotate. Scroll or pinch to zoom. Select a painted part on the model to edit it.</p>
      <button type="button" onClick={()=>api.current?.capture()}><Download size={16} aria-hidden="true"/> Download PNG</button>
    </div>
    <p role="status" className={styles.live}>{message}</p>
  </>;
}
