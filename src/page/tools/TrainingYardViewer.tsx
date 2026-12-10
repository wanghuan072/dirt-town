'use client';

import type { PaintGeometry } from '@/lib/data/paint-geometry';

import { useEffect, useRef, useState } from 'react';
import { Camera, Crosshair, RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { hopper, stockpile, targetVolume, type ArmConfig, type Exercise, type Pose } from '@/lib/tools/excavator-training';
import type { Contact, CuttableSoil } from '@/lib/tools/yard-collision';
import styles from '@/style/page/tools/trainer.module.css';
import TrainingScene from './TrainingScene';
import { createTrainingYard, disposeTrainingScene } from './training-yard';

type YardState = { config: ArmConfig; geometry: PaintGeometry['excavator']; pile: CuttableSoil; pose: Pose; exercise: Exercise; ready: boolean; reset: number; contact: Contact|null; inSoil: boolean };
type View = 'yard' | 'target';

export default function TrainingYardViewer(props: YardState) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  const changeView = useRef<(view: View) => void>(null);
  const [view, setView] = useState<View>('yard');
  const [unavailable, setUnavailable] = useState(false);
  const holding = props.exercise.bucket > 0 && !props.inSoil && props.contact !== 'soil';
  const complete = props.exercise.delivered >= targetVolume;

  useEffect(() => { latest.current = props; }, [props]);
  useEffect(() => {
    if (view !== 'target') return;
    if (holding || complete || props.exercise.cycles === 0) {
      changeView.current?.('target');
      return;
    }
    // Let an unloading close-up finish before following the next target.
    const nextTarget = window.setTimeout(() => changeView.current?.('target'), 1250);
    return () => window.clearTimeout(nextTarget);
  }, [holding, complete, props.exercise.cycles, view]);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface || unavailable) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: surface, antialias: true });
    } catch {
      queueMicrotask(() => setUnavailable(true));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const yard = createTrainingYard(props.pile,props.config,props.geometry);
    const camera = new THREE.PerspectiveCamera(45, 1, .1, 155);
    const orbit = new OrbitControls(camera, surface);
    orbit.enableDamping = true;
    orbit.enablePan = false;
    orbit.minDistance = 3;
    orbit.maxDistance = 43;
    orbit.maxPolarAngle = Math.PI * .485;
    let redraw = true;
    changeView.current = (next) => {
      if (next === 'target') {
        const { exercise, inSoil, contact } = latest.current;
        const target = (exercise.bucket && !inSoil && contact !== 'soil') || exercise.delivered >= targetVolume ? hopper : stockpile;
        orbit.target.set(target.x, 1, target.z);
        camera.position.set(target.x + 5.5, 4.8, target.z + 4.6);
      } else {
        orbit.target.set(3, 1.45, 3.3);
        camera.position.set(15.9, 7.5, 15.8);
      }
      orbit.update();
      redraw = true;
    };
    changeView.current('yard');

    const size = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.fov = camera.aspect < 1.05 ? 60 : 45;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      redraw = true;
    });
    size.observe(surface);
    const onLoss = (event: Event) => {
      event.preventDefault();
      setUnavailable(true);
    };
    surface.addEventListener('webglcontextlost', onLoss);

    let lastState: YardState | null = null;
    let effectsActive = false;
    const visibility = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) {
        renderer.setAnimationLoop(null);
        return;
      }
      renderer.setAnimationLoop((ms) => {
        const { config, pose, exercise, ready, reset, inSoil, contact } = latest.current;
        const orbitMoved = orbit.update();
        if (!redraw && !orbitMoved && !effectsActive && lastState === latest.current) return;
        lastState = latest.current;
        redraw = false;
        // Draw exactly the pose accepted by the swept collision check.
        effectsActive = yard.update(config, pose, exercise, ready, ms / 1000, reset, inSoil || contact === 'soil');
        renderer.render(yard.scene, camera);
      });
    });
    visibility.observe(surface);

    return () => {
      changeView.current = null;
      size.disconnect();
      visibility.disconnect();
      surface.removeEventListener('webglcontextlost', onLoss);
      renderer.setAnimationLoop(null);
      orbit.dispose();
      disposeTrainingScene(yard.scene);
      renderer.dispose();
    };
  }, [unavailable, props.pile, props.config, props.geometry]);

  function selectView(next: View) {
    setView(next);
    changeView.current?.(next);
  }

  if (unavailable) return <TrainingScene config={props.config} pose={props.pose} exercise={props.exercise} pile={props.pile}/>;

  const status = complete ? 'Shift complete' : props.contact==='ground'?'Ground contact':props.contact==='truck'?'Truck contact':
    props.contact==='soil'?'Stockpile contact':props.ready ? 'Bucket in position' : props.inSoil ? 'Cutting into soil' : holding ? 'Target · Truck bed' : 'Target · Stockpile';
  return <div className={styles.yard}>
    <canvas ref={canvas} className={styles.canvas} role="img" aria-label="3D excavator, stockpile and haul truck at a forest jobsite"/>
    <div className={styles.yardStatus} data-ready={props.ready || complete}><span aria-hidden="true"/>{status}</div>
    <div className={styles.cameraControls} aria-label="Camera controls" role="group">
      <button type="button" aria-pressed={view === 'yard'} onClick={() => selectView('yard')}><Camera size={15} aria-hidden="true"/> Jobsite</button>
      <button type="button" aria-pressed={view === 'target'} onClick={() => selectView('target')}><Crosshair size={15} aria-hidden="true"/> Target</button>
      <button type="button" aria-label="Reset camera" onClick={() => selectView('yard')}><RotateCcw size={15} aria-hidden="true"/></button>
    </div>
    <span className={styles.cameraHint}>Drag to orbit · Scroll or pinch to zoom</span>
  </div>;
}
