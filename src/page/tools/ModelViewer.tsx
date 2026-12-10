'use client';
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import styles from '@/style/page/tools/tools.module.css';

export type TerrainPreview={pixels:Uint8Array;size:number;height:number};
function makeTerrain({pixels,size,height}:TerrainPreview) {
  const samples=Math.min(size-1,128);
  const geometry=new T.PlaneGeometry(9,9,samples,samples);
  geometry.rotateX(-Math.PI/2);
  const positions=geometry.attributes.position;
  const colors:number[]=[];
  const low=new T.Color('#bda26a'), high=new T.Color('#3d723e');
  for(let row=0;row<=samples;row++){
    for(let col=0;col<=samples;col++){
      const fraction=pixels[Math.round(row*(size-1)/samples)*size+Math.round(col*(size-1)/samples)]/255;
      positions.setY(row*(samples+1)+col,fraction*height/20);
      const color=low.clone().lerp(high,fraction);
      colors.push(color.r,color.g,color.b);
    }
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));
}
export default function ModelViewer({terrain}:{terrain:TerrainPreview}) {
  const container=useRef<HTMLDivElement>(null);
  const content=useRef<T.Group|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const host=container.current;
    if(!host)return;
    let renderer:T.WebGLRenderer;
    try {renderer=new T.WebGLRenderer({antialias:true});}
    catch {queueMicrotask(()=>setFailed(true));return;}
    const scene=new T.Scene();
    scene.background=new T.Color('#e5eed9');
    content.current=new T.Group();scene.add(content.current);
    scene.add(new T.HemisphereLight('#fffde4','#687153',2));
    const light=new T.DirectionalLight('#fff1d7',2);light.position.set(6,9,8);scene.add(light);
    const floor=new T.GridHelper(14,14,'#8c9d73','#bac7a7');scene.add(floor);
    const camera=new T.PerspectiveCamera(42,1,.1,100);camera.position.set(9,8,10);
    const orbit=new OrbitControls(camera,renderer.domElement);
    orbit.target.set(0,1,0);orbit.enableDamping=true;orbit.minDistance=3;orbit.maxDistance=26;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    host.append(renderer.domElement);renderer.domElement.setAttribute('aria-label','Drag to rotate the 3D preview and scroll to zoom');
    const observer=new ResizeObserver(()=>{
      camera.aspect=host.clientWidth/Math.max(1,host.clientHeight);camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth,host.clientHeight);
    });
    observer.observe(host);
    renderer.setAnimationLoop(()=>{orbit.update();renderer.render(scene,camera);});
    return ()=>{
      observer.disconnect();orbit.dispose();renderer.setAnimationLoop(null);renderer.dispose();renderer.domElement.remove();
      floor.geometry.dispose();floor.material.dispose();content.current=null;
    };
  },[]);
  useEffect(()=>{
    const group=content.current;
    if(!group)return;
    const model=makeTerrain(terrain);
    group.add(model);
    return ()=>{
      group.remove(model);
      model.traverse(object=>{if(object instanceof T.Mesh){object.geometry.dispose();object.material.dispose();}});
    };
  },[terrain]);
  return failed?<p role="status">WebGL is unavailable in this browser. The 2D preview is still available.</p>:<div ref={container} className={styles.modelViewport}/>;
}
