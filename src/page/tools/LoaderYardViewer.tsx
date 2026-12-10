'use client';

import type { PaintGeometry } from '@/lib/data/paint-geometry';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { Camera, Crosshair, Map, Truck } from 'lucide-react';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { hopper, stockpile } from '@/lib/tools/excavator-training';
import { canLoadTruck, loaderBucket, loaderDeliveryComplete, loaderDischarge, type LoaderConfig, type LoaderStockpile } from '@/lib/tools/loader-training';
import shared from '@/style/page/tools/trainer.module.css';
import styles from '@/style/page/tools/loader.module.css';
import { createLoaderYard } from './loader-yard';
import { disposeTrainingScene } from './training-yard';
import type { LoaderSession } from './LoaderTrainer';

type CameraMode = 'follow' | 'bucket' | 'yard';
const left = -8.8, width = 21.2, top = -7.5, depth = 21.2;
const location = (x: number, z: number) => ({ left: 100 * (x - left) / width + '%', top: 100 * (z - top) / depth + '%' });

export default function LoaderYardViewer({ config, geometry, pile, session, snapshot }: {
  config: LoaderConfig; geometry: PaintGeometry['loader']; pile: LoaderStockpile; session: RefObject<LoaderSession>; snapshot: LoaderSession;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mode = useRef<CameraMode>('follow');
  const resetCamera = useRef<() => void>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>('follow');
  const [fallback, setFallback] = useState(false);
  const loaded = snapshot.exercise.bucket > .01 && snapshot.phase !== 'cutting';
  const finished = loaderDeliveryComplete(snapshot.exercise.delivered);
  const ready = loaded ? canLoadTruck(config, snapshot.pose) : snapshot.resistance > .02;
  const yardStatus = finished ? 'Delivery target reached'
    : snapshot.contact==='truck' ? 'Truck contact'
    : snapshot.contact==='ground' ? 'Ground contact'
    : snapshot.contact==='soil' ? 'Stockpile contact'
    : snapshot.phase === 'cutting' ? 'Cutting into soil'
    : snapshot.phase === 'unloading' ? 'Loading the truck'
    : snapshot.phase === 'spilling' ? 'Spilling soil'
    : loaded && ready ? 'Truck bed in range'
    : loaded ? 'Target · Truck bed' : 'Target · Stockpile';

  useEffect(() => {
    if (fallback || !canvas.current) return;
    const surface = canvas.current;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: surface, antialias: true });
    } catch {
      queueMicrotask(() => setFallback(true));
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    const yard = createLoaderYard(config,pile,geometry);
    const camera = new T.PerspectiveCamera(46,1,.1,149);
    const orbit = new OrbitControls(camera,surface);
    orbit.enableDamping = true;
    orbit.enablePan = false;
    orbit.minDistance = 4.5;
    orbit.maxDistance = 42;
    orbit.maxPolarAngle = Math.PI * .47;

    const focus = new T.Vector3(), offset = new T.Vector3();
    let redraw = true, lastFrame = 0, last: LoaderSession | null = null, effects = false;
    resetCamera.current = () => {
      const pose = session.current.pose;
      if (mode.current === 'follow') {
        orbit.target.set(pose.x + 1.2,1.2,pose.z);
        camera.position.set(pose.x-7.1,5.5,pose.z+7.3);
      } else if (mode.current === 'bucket') {
        const tip = loaderBucket(config, pose);
        orbit.target.set(tip.x, Math.max(.46, tip.y), tip.z);
        camera.position.copy(orbit.target).add(new T.Vector3(-3.8, 2.8, 4.15));
      } else {
        orbit.target.set(2.4,.5,3.2);
        camera.position.set(6.5,24,12);
      }
      orbit.update();
      redraw = true;
    };
    resetCamera.current();

    const size = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (!width || !height) return;
      camera.aspect = width/height;
      camera.fov = camera.aspect < 1 ? 59 : 46;
      camera.updateProjectionMatrix();
      renderer.setSize(width,height,false);
      redraw = true;
    });
    size.observe(surface);
    const visibility = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) {
        renderer.setAnimationLoop(null);
        return;
      }
      redraw = true;
      renderer.setAnimationLoop((ms) => {
        const current = session.current;
        const { pose, exercise, reset, phase, resistance, spilled } = current;
        if (mode.current === 'follow') {
          focus.set(pose.x+Math.cos(pose.heading)*1.2,1.2,pose.z+Math.sin(pose.heading)*1.2);
        } else if (mode.current === 'bucket') {
          const tip = loaderBucket(config, pose);
          focus.set(tip.x, Math.max(.46, tip.y), tip.z);
        }
        if (mode.current !== 'yard') {
          offset.copy(focus).sub(orbit.target).multiplyScalar(1-Math.exp(-Math.min(ms-lastFrame,50)/180));
          orbit.target.add(offset);
          camera.position.add(offset);
        } else offset.set(0,0,0);
        lastFrame = ms;
        const orbitMoved = orbit.update();
        if (!redraw && !orbitMoved && !effects && current === last && offset.lengthSq() < .000002) return;
        redraw = false;
        last = current;
        const carrying = exercise.bucket > .01 && phase !== 'cutting';
        const discharge = loaderDischarge(config, pose);
        effects = yard.update(pose, exercise, carrying ? discharge.reachesBed : resistance > .02, ms/1000, reset, {
          bearing: pose.heading + T.MathUtils.degToRad(pose.steer * .5),
          discharge, spilled, target: carrying ? 'truck' : 'stockpile',
        });
        renderer.render(yard.scene,camera);
      });
    });
    visibility.observe(surface);

    const onLoss = (event: Event) => { event.preventDefault(); setFallback(true); };
    surface.addEventListener('webglcontextlost',onLoss);
    return () => {
      resetCamera.current = null;
      size.disconnect();
      visibility.disconnect();
      surface.removeEventListener('webglcontextlost',onLoss);
      renderer.setAnimationLoop(null);
      orbit.dispose();
      disposeTrainingScene(yard.scene);
      renderer.dispose();
    };
  }, [config, geometry, fallback, pile, session]);

  function select(modeChoice: CameraMode) {
    mode.current = modeChoice;
    setCameraMode(modeChoice);
    resetCamera.current?.();
  }

  const tip = loaderBucket(config,snapshot.pose);
  const overview = <div className={styles.map} aria-hidden="true">
    <span className={styles.pileMarker} style={location(stockpile.x,stockpile.z)} title="Stockpile"/>
    <span className={styles.truckMarker} style={location(hopper.x,hopper.z)} title="Truck bed"/>
    <span className={styles.bucketMarker} style={location(tip.x,tip.z)}/>
    <span className={styles.loaderMarker} style={{ ...location(snapshot.pose.x,snapshot.pose.z), rotate: snapshot.pose.heading+'rad' }}/>
  </div>;

  return <div className={shared.yard}>
    {fallback ? <div className={styles.fallback}>{overview}<span>2D yard overview</span></div> : <>
      <canvas ref={canvas} className={shared.canvas} role="img" aria-label="Articulated wheel loader, stockpile and haul truck in a 3D jobsite"
        onPointerDown={event=>event.currentTarget.closest<HTMLElement>('[tabindex]')?.focus({preventScroll:true})}/>
      <div className={styles.minimap}>{overview}</div>
      <div className={shared.cameraControls} aria-label="Loader camera" role="group">
        <button type="button" aria-label="Follow loader" aria-pressed={cameraMode==='follow'} onClick={()=>select('follow')}><Camera size={15} aria-hidden="true"/> Follow</button>
        <button type="button" aria-label="Bucket close-up" aria-pressed={cameraMode==='bucket'} onClick={()=>select('bucket')}><Crosshair size={15} aria-hidden="true"/> Bucket</button>
        <button type="button" aria-label="Yard overview" aria-pressed={cameraMode==='yard'} onClick={()=>select('yard')}><Map size={15} aria-hidden="true"/> Yard</button>
      </div>
    </>}
    <div className={shared.yardStatus} data-ready={ready || finished}><Truck size={14} aria-hidden="true"/>
      {yardStatus}
    </div>
  </div>;
}
