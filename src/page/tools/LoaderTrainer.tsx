'use client';

import type { PaintGeometry } from '@/lib/data/paint-geometry';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { ArrowDown, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { hopper, stockpile } from '@/lib/tools/excavator-training';
import {
  advanceLoader, createLoaderStockpile, initialLoaderPose, initialLoaderWork, loaderBucket, loaderBucketVolume, loaderDeliveryComplete,
  loaderTargetVolume, workLoaderSoil, type LoaderConfig, type LoaderInput, type LoaderPose, type LoaderWork,
} from '@/lib/tools/loader-training';
import styles from '@/style/page/tools/trainer.module.css';
import loader from '@/style/page/tools/loader.module.css';
import type { Contact } from '@/lib/tools/yard-collision';

const LoaderYard = dynamic(() => import('./LoaderYardViewer'), {
  ssr: false,
  loading: () => <div className={styles.yardLoader} role="status">Loading the loader yard…</div>,
});

export type LoaderSession = LoaderWork & { pose: LoaderPose; reset: number; contact: Contact | null };
const initial: LoaderSession = { ...initialLoaderWork, pose: initialLoaderPose, reset: 0, contact: null };
const controls = [
  { key: 'KeyW', name: 'Drive forward', hint: 'W', icon: ArrowUp },
  { key: 'KeyS', name: 'Reverse', hint: 'S', icon: ArrowDown },
  { key: 'KeyA', name: 'Steer left', hint: 'A', icon: ArrowLeft },
  { key: 'KeyD', name: 'Steer right', hint: 'D', icon: ArrowRight },
  { key: 'ArrowUp', name: 'Raise arms', hint: '↑', icon: ArrowUp },
  { key: 'ArrowDown', name: 'Lower arms', hint: '↓', icon: ArrowDown },
  { key: 'ArrowLeft', name: 'Curl back', hint: '←', icon: RotateCcw },
  { key: 'ArrowRight', name: 'Tip forward', hint: '→', icon: ArrowDownToLine },
] as const;
const driveKeys = new Set<string>([...controls.map(({ key }) => key), 'Space']);

function command(keys: ReadonlySet<string>): LoaderInput {
  const axis = (positive: string, negative: string) => Number(keys.has(positive)) - Number(keys.has(negative));
  return {
    throttle: axis('KeyW', 'KeyS'), steer: axis('KeyD', 'KeyA'),
    lift: axis('ArrowUp', 'ArrowDown'), tilt: axis('ArrowLeft', 'ArrowRight'), brake: keys.has('Space'),
  };
}

export default function LoaderTrainer({config,geometry}: {config:LoaderConfig;geometry:PaintGeometry['loader']}) {
  const live = useRef(initial);
  const [snapshot, setSnapshot] = useState(initial);
  const [pile] = useState(createLoaderStockpile);
  const keyboard = useRef(new Set<string>());
  const touch = useRef(new Map<number, string>());
  const pulses = useRef(new Map<string, number>());

  useEffect(() => {
    let frame = 0, lastTime = 0, lastReport = 0;
    let reported = live.current;
    const pressed = keyboard.current, pointers = touch.current, emulated = pulses.current;
    function release() { pressed.clear(); pointers.clear(); emulated.clear(); }
    function tick(time: number) {
      const dt = lastTime ? Math.max(0, (time - lastTime) / 1000) : 0;
      lastTime = time;
      for (const [key, until] of emulated) if (time >= until) emulated.delete(key);
      const active = pressed.size || pointers.size || emulated.size;
      const previous = live.current;
      if (active || previous.pose.speed || previous.pose.steer || previous.phase !== 'idle') {
        const input = command(new Set([...pressed, ...pointers.values(), ...emulated.keys()]));
        const {pose,removed,contact:hit} = advanceLoader(config, previous.pose, input, previous.exercise.bucket, dt, previous.resistance,pile);
        const contact = hit ?? (pose === previous.pose ? previous.contact : null);
        const work = workLoaderSoil(config, pose, previous, pile, dt, removed);
        if (work !== previous || pose !== previous.pose || contact !== previous.contact) live.current = { ...work, pose, contact, reset: previous.reset };
      }
      if (reported !== live.current && (time - lastReport > 85 || reported.phase !== live.current.phase || reported.contact !== live.current.contact)) {
        reported = live.current;
        setSnapshot(reported);
        lastReport = time;
      }
      frame = requestAnimationFrame(tick);
    }
    function keyUp(event: globalThis.KeyboardEvent) { pressed.delete(event.code); }
    window.addEventListener('blur', release);
    window.addEventListener('keyup', keyUp);
    frame = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('blur', release);
      window.removeEventListener('keyup', keyUp);
      cancelAnimationFrame(frame);
      release();
    };
  }, [config, pile]);

  function commit(state: LoaderSession) {
    live.current = state;
    setSnapshot(state);
  }

  function keyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target instanceof HTMLButtonElement && (event.code === 'Enter' || event.code === 'Space')) return;
    if (driveKeys.has(event.code)) {
      event.preventDefault();
      keyboard.current.add(event.code);
    }
  }

  function holdButton(event: PointerEvent<HTMLButtonElement>) {
    const key = event.currentTarget.dataset.control;
    if (!key || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    touch.current.set(event.pointerId, key);
  }

  function releaseButton(event: PointerEvent<HTMLButtonElement>) {
    touch.current.delete(event.pointerId);
  }

  function activateButton(event: MouseEvent<HTMLButtonElement>) {
    const key = event.currentTarget.dataset.control;
    if (key && event.detail === 0) pulses.current.set(key, performance.now() + 175);
  }

  const { pose, exercise, phase, spilled } = snapshot;
  const tip = loaderBucket(config, pose);
  const finished = loaderDeliveryComplete(exercise.delivered);
  const carrying = exercise.bucket > .01 && phase !== 'cutting';
  const target = carrying ? hopper : stockpile;
  const distance = Math.hypot(tip.x - target.x, tip.z - target.z);
  const instruction = finished ? 'Delivery target reached'
    : snapshot.contact==='truck' ? 'Bucket against the truck. Raise the arms before moving closer.'
    : snapshot.contact==='ground' ? 'Bucket on the ground. Raise the arms or curl back.'
    : snapshot.contact==='soil' ? 'Bucket stopped by the pile. Curl or back out with the load.'
    : phase === 'cutting' ? 'Keep pushing and curl back to fill the bucket'
    : phase === 'unloading' ? 'Soil is flowing into the truck'
    : phase === 'spilling' ? 'Soil is spilling. Curl the bucket back.'
    : carrying ? 'Raise the bucket and tip it over the truck bed'
    : 'Drive into the pile with the cutting edge low';

  return <section className={styles.trainer} aria-labelledby="loader-exercise" onKeyDown={keyDown}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) keyboard.current.clear(); }}>
    <div className={styles.heading}>
      <div><h2 id="loader-exercise">Load the haul truck</h2><p>Deliver {loaderTargetVolume} m³ of soil from the stockpile.</p></div>
      <button type="button" className={styles.reset} onClick={() => {
        keyboard.current.clear(); touch.current.clear(); pulses.current.clear();
        pile.reset();
        commit({ ...initial, reset: live.current.reset + 1 });
      }}><RotateCcw size={16} aria-hidden="true"/> Reset practice</button>
    </div>
    <div className={styles.workbench}>
      <div>
        <div className={styles.viewport} tabIndex={0} aria-label="Wheel loader keyboard practice area" aria-describedby="loader-help">
          <LoaderYard config={config} geometry={geometry} pile={pile} session={live} snapshot={snapshot}/>
        </div>
        <p className={styles.keyboard} id="loader-help">This flat yard excludes the December 20 uphill speed bonus. Focus the yard to use the keyboard, or hold the on-screen buttons. Keep the cutting edge low as you enter the pile. <kbd>Space</kbd> brakes.</p>
        <dl className={styles.readouts}>
          <div><dt>Speed</dt><dd>{(pose.speed * 3.6).toFixed(1)} km/h</dd></div>
          <div><dt>Bucket load</dt><dd>{exercise.bucket.toFixed(2)} m³</dd></div>
          <div><dt>Delivered</dt><dd>{exercise.delivered.toFixed(2)} / {loaderTargetVolume} m³</dd></div>
        </dl>
      </div>
      <div className={styles.controls}>
        <h3><SlidersHorizontal size={18} aria-hidden="true"/> Loader controls</h3>
        <div className={loader.commands}>
          {controls.map(({ key, name, hint, icon: Icon }) => <button type="button" aria-label={name} key={key} data-control={key}
            onPointerDown={holdButton} onLostPointerCapture={releaseButton} onClick={activateButton}>
            <Icon size={15} aria-hidden="true"/><span>{name}</span><kbd>{hint}</kbd>
          </button>)}
        </div>
        <button className={loader.brake} type="button" data-control="Space"
          onPointerDown={holdButton} onLostPointerCapture={releaseButton} onClick={activateButton}>Brake <kbd>Space</kbd></button>
        <div className={styles.actionBox}>
          <strong role="status">{instruction}</strong>
          <div className={loader.gauge}><progress aria-label="Bucket fill" max={loaderBucketVolume} value={exercise.bucket}/><span>{Math.round(100 * exercise.bucket / loaderBucketVolume)}% full</span></div>
          <div className={loader.gauge}><progress aria-label="Soil delivery progress" max={loaderTargetVolume} value={exercise.delivered}/><span>{exercise.cycles} {exercise.cycles === 1 ? 'load' : 'loads'}</span></div>
          <div className={styles.alignment} data-ready={phase === 'cutting' || phase === 'unloading'}>
            <span>Cutting edge <b>{tip.y.toFixed(2)} m</b></span><span>Target offset <b>{distance.toFixed(1)} m</b></span>
            <span>Soil resistance <b>{Math.round(snapshot.resistance * 100)}%</b></span><span>Spilled <b>{spilled.toFixed(2)} m³</b></span>
          </div>
          <details className={styles.poseHint}>
            <summary>Work route</summary>
            <p>Push into the pile with the bucket level. Curl gently while pushing to finish the scoop. Reverse while steering left, then straighten toward the truck. Raise the arms before entering the truck’s loading area. Hold Tip forward over the bed and wait for the bucket to empty.</p>
          </details>
        </div>
      </div>
    </div>
    <p className={styles.note}>Loader geometry and control limits use the Large Wheel Loader configuration. Soil and vehicle dynamics are simplified for browser practice. <a href="/machines/large-wheel-loader">Large Wheel Loader specs</a></p>
  </section>;
}
