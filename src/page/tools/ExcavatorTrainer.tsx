'use client';

import type { PaintGeometry } from '@/lib/data/paint-geometry';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowDownToLine, RotateCcw, SlidersHorizontal, Truck } from 'lucide-react';
import { armPoints, checkBucket, digPose, dumpPose, emptyExercise, excavatorBucketVolume, hopper, moveExcavator, moveSoil, poseRange, startPose, stockpile, targetVolume, type ArmConfig, type Pose } from '@/lib/tools/excavator-training';
import { createCuttableSoil, type Contact, type CuttableSoil } from '@/lib/tools/yard-collision';
import styles from '@/style/page/tools/trainer.module.css';

const TrainingYard = dynamic(() => import('./TrainingYardViewer'), {
  ssr: false,
  loading: () => <div className={styles.yardLoader} role="status">Loading the training yard…</div>,
});

const joints = [
  {id:'boom',name:'Boom',keys:'Up / Down'},
  {id:'stick',name:'Stick',keys:'W / S'},
  {id:'bucket',name:'Bucket curl',keys:'Left / Right'},
  {id:'swing',name:'Cab swing',keys:'A / D'},
] as const;

const currentKeys:Record<string,string>={KeyK:'ArrowUp',KeyI:'ArrowDown',KeyJ:'ArrowLeft',KeyL:'ArrowRight',KeyW:'KeyW',KeyS:'KeyS',KeyA:'KeyA',KeyD:'KeyD'};
const tuning={speed:100,force:100,antiLift:true,stability:true};
const moves: Record<string,readonly [keyof Pose,number]> = {
  ArrowUp:['boom',1],ArrowDown:['boom',-1],KeyW:['stick',1],KeyS:['stick',-1],
  ArrowLeft:['bucket',1],ArrowRight:['bucket',-1],KeyA:['swing',-2],KeyD:['swing',2],
};

function adjusted(config:ArmConfig,pose:Pose,joint:keyof Pose,value:number): Pose {
  const [min,max]=poseRange(config,joint);
  return {...pose,[joint]:Math.min(max,Math.max(min,value))};
}

const initial = { pose: startPose, exercise: emptyExercise, message: '', reset: 0, auto: false, contact: null as Contact|null, digging:false };
type TrainingState = typeof initial;
type TrainingAction =
  | { type: 'move'; joint: keyof Pose; value: number }
  | { type: 'drive'; elapsed: number; keys: string[]; settings:typeof tuning }
  | { type: 'transfer' | 'reset' | 'toggle-auto' };

function updateTraining(config: ArmConfig, pile: CuttableSoil, state: TrainingState, action: TrainingAction): TrainingState {
  if (action.type === 'reset') {
    pile.reset();
    return { ...initial, reset: state.reset + 1, auto: state.auto, message: 'Practice reset.' };
  }
  if (action.type === 'toggle-auto') return { ...state, auto: !state.auto };

  let pose = state.pose;
  if (action.type === 'move') pose = adjusted(config, pose, action.joint, action.value);
  if (action.type==='transfer' && !state.exercise.bucket) pose=adjusted(config,pose,'bucket',pose.bucket+24);
  if (action.type === 'drive') {
    const { tip } = armPoints(config, state.pose);
    const dragging = tip.y < pile.heightAt(tip.x, tip.z) + .14
      && Math.hypot(tip.x - stockpile.x, tip.z - stockpile.z) < stockpile.radius;
    const {speed:flow,force,antiLift,stability}=action.settings;
    const sharing=1/Math.sqrt(action.keys.length);
    for (const key of action.keys) {
      const [joint, direction] = moves[key];
      // Practice response only. Patch notes describe force changes, not absolute joint rates.
      let speed = direction * 48 * sharing * flow/100;
      if(joint==='stick')speed*=1.25;
      if(joint==='swing')speed*=.8;
      if(dragging&&joint==='boom'&&direction<0&&antiLift)speed*=.2;
      if(joint==='boom'&&stability)speed*=.85;
      if (dragging && !(joint === 'boom' && direction > 0)) speed *= Math.min(1,.55*force/100);
      if (state.exercise.bucket && joint === 'swing') speed *= .78;
      pose = adjusted(config, pose, joint, pose[joint] + speed * action.elapsed);
    }
  }
  const movement = pose === state.pose ? { pose, contact:state.contact, removed:0 } : moveExcavator(config,state.pose,pose,state.exercise,pile);
  pose=movement.pose;
  const exercise=movement.removed>0 ? {...state.exercise,bucket:Math.min(excavatorBucketVolume,state.exercise.bucket+movement.removed)} : state.exercise;
  const next={...state,pose,exercise,contact:movement.contact,digging:movement.removed>0,
    message:movement.removed>0?'Soil is collecting in the bucket.':state.message};
  const crossedCurl = state.exercise.bucket > 0 && state.pose.bucket > -12 && pose.bucket <= -12;
  if (!(action.type==='transfer' && state.exercise.bucket>0) && !(state.auto && crossedCurl)) {
    return action.type==='transfer' && movement.removed===0 ? {...next,message:'Lower the cutting edge into the pile, then curl back.'} : next;
  }
  const failure = checkBucket(config, pose, exercise);
  if (failure) return { ...next, message: action.type === 'transfer' ? failure : state.message };
  return {
    ...next, exercise: moveSoil(exercise),
    message: 'Soil delivered to the truck.',
  };
}

function JointControl({ joint, value, range, update }: {
  joint: {id:keyof Pose;keys:string;name:string}; value: number; range: [number,number]; update: (value:number)=>void;
}) {
  const [draft,setDraft]=useState<string|null>(null);
  const [min,max]=range;
  return <div className={styles.joint}>
    <label htmlFor={'joint-'+joint.id}>{joint.name} <kbd>{joint.keys}</kbd></label>
    <input aria-label={joint.name+' degrees'} type="number" min={min} max={max} step="0.1" value={draft??Math.round(value*10)/10}
      onChange={event=>{
        setDraft(event.currentTarget.value);
        const n=event.currentTarget.valueAsNumber;
        if(Number.isFinite(n)&&n>=min&&n<=max)update(n);
      }}
      onBlur={event=>{
        const n=event.currentTarget.valueAsNumber;
        if(Number.isFinite(n))update(n);
        setDraft(null);
      }}
      onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();}}/>
    <input id={'joint-'+joint.id} type="range" min={min} max={max} step="0.1" value={value} onChange={event=>update(Number(event.currentTarget.value))}/>
  </div>;
}

export default function ExcavatorTrainer({config,geometry}: {config:ArmConfig;geometry:PaintGeometry['excavator']}) {
  const [pile]=useState(()=>createCuttableSoil('excavator'));
  const live=useRef(initial);
  const [{ pose, exercise, message, reset, auto, contact, digging }, setTraining] = useState(initial);
  function dispatch(action:TrainingAction){
    live.current=updateTraining(config,pile,live.current,action);
    setTraining(live.current);
  }
  const [legacy,setLegacy]=useState(false);
  const [settings,setSettings]=useState(tuning);
  const mapped=(code:string)=>legacy?code:currentKeys[code];
  const held = useRef(new Set<string>());
  const frame = useRef<number | null>(null);
  useEffect(() => {
    const keys = held.current;
    function releaseKeys() { keys.clear(); }
    window.addEventListener('blur', releaseKeys);
    return () => {
      window.removeEventListener('blur', releaseKeys);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, []);

  const {tip}=armPoints(config,pose);
  const holding=exercise.bucket>0;
  const finished=exercise.delivered>=targetVolume-.0001;
  const hint=holding&&!digging?dumpPose:digPose;
  const instruction=finished?'Practice complete':digging?'Curl the teeth back through the cut'
    : holding?'Lift the load and swing to the truck':'Reach into the marked stockpile';
  const ready=holding&&checkBucket(config,pose,exercise)===null;
  const target = holding ? hopper : stockpile;
  const offset = Math.hypot(tip.x - target.x, tip.z - target.z);
  const contactText=contact==='truck'?'Bucket against the truck. Lift before swinging.':
    contact==='ground'?'Bucket resting on the ground. Raise or curl away.':
    contact==='soil'?'Bucket stopped by the pile. Lift the load before swinging.':'';

  function startMotion() {
    let lastTime = performance.now();
    function drive(time: number) {
      if (!held.current.size) {
        frame.current = null;
        return;
      }
      dispatch({ type: 'drive', elapsed: Math.min(40, Math.max(0, time - lastTime)) / 1000, settings, keys: [...held.current] });
      lastTime = time;
      frame.current = requestAnimationFrame(drive);
    }
    frame.current = requestAnimationFrame(drive);
  }

  function onPracticeKey(event:KeyboardEvent<HTMLDivElement>){
    if(event.target!==event.currentTarget||event.ctrlKey||event.metaKey||event.altKey)return;
    if(event.key==='Enter'){event.preventDefault();if(!event.repeat)dispatch({ type: 'transfer' });return;}
    const code=mapped(event.code);
    if(!Object.hasOwn(moves, code))return;
    event.preventDefault();
    if (event.repeat) return;
    held.current.add(code);
    dispatch({ type: 'drive', elapsed: 1 / 60, settings, keys: [code] });
    if (frame.current === null) startMotion();
  }

  return <section className={styles.trainer} aria-labelledby="exercise-title">
    <div className={styles.heading}>
      <div><h2 id="exercise-title">Stockpile to truck</h2><p>Move {targetVolume} m³ of soil from the pile to the truck.</p></div>
      <button type="button" className={styles.reset} onClick={()=>dispatch({ type: 'reset' })}>
        <RotateCcw size={16} aria-hidden="true"/> Reset practice
      </button>
    </div>
    <div className={styles.workbench}>
      <div>
        <div className={styles.viewport} tabIndex={0} aria-label="Excavator keyboard practice area" aria-describedby="keyboard-help" onKeyDown={onPracticeKey}
          onKeyUp={event=>held.current.delete(mapped(event.code))} onBlur={()=>held.current.clear()}
          onPointerDown={event=>{ if(event.target instanceof HTMLCanvasElement)event.currentTarget.focus({ preventScroll: true }); }}>
          <TrainingYard config={config} geometry={geometry} pile={pile} pose={pose} exercise={exercise} ready={ready} reset={reset} contact={contact} inSoil={digging}/>
        </div>
        <p className={styles.keyboard} id="keyboard-help">Focus the yard. {legacy?'Use arrows for boom and bucket.':'K raises the boom, I lowers it. J curls and L opens the bucket. Travel and auxiliary tools are outside this exercise.'} Press <kbd>Enter</kbd> to scoop or dump. <a href="#control-settings">Game bindings</a></p>
        <dl className={styles.readouts}>
          <div><dt>Bucket load</dt><dd>{exercise.bucket.toFixed(2)} m³</dd></div>
          <div><dt>Soil delivered</dt><dd>{exercise.delivered.toFixed(2)} / {targetVolume} m³</dd></div>
          <div><dt>Completed loads</dt><dd>{exercise.cycles}</dd></div>
        </dl>
      </div>
      <div className={styles.controls}>
        <h3><SlidersHorizontal size={18} aria-hidden="true"/> Machine controls</h3>
        <label>Keyboard layout <select value={legacy?'launch':'current'} onChange={e=>{held.current.clear();setLegacy(e.target.value==='launch');}}>
          <option value="current">December 10 · WASD + IJKL</option><option value="launch">Classic practice · WASD + arrows</option>
        </select></label>
        <details><summary>Practice hydraulics</summary>
          <p>Approximate response for practice. Shared flow slows simultaneous movements. Anti-lift softens downward pressure at the pile. Stability smooths boom speed. The chassis stays fixed.</p>
          {(['speed','force'] as const).map(key=><label key={key}>Pump {key} {settings[key]}% <input type="range" min="50" max="150" value={settings[key]} onChange={e=>setSettings({...settings,[key]:Number(e.target.value)})}/></label>)}
          <label><input type="checkbox" checked={settings.antiLift} onChange={e=>setSettings({...settings,antiLift:e.target.checked})}/> Anti-lift</label>
          <label><input type="checkbox" checked={settings.stability} onChange={e=>setSettings({...settings,stability:e.target.checked})}/> Stability</label>
        </details>
        <div className={styles.joints}>{joints.map(joint=><JointControl key={joint.id} joint={legacy?joint:{...joint,keys:joint.id==='boom'?'K / I':joint.id==='bucket'?'J / L':joint.keys}} value={pose[joint.id]}
          range={poseRange(config,joint.id)} update={value=>dispatch({ type: 'move', joint: joint.id, value })}/>)}</div>
        <div className={styles.actionBox}>
          <strong>{instruction}</strong>
          <div className={styles.loadProgress}>
            <Truck size={16} aria-hidden="true"/>
            <progress max={targetVolume} value={exercise.delivered} aria-label="Soil delivery progress"/>
            <span>{exercise.cycles} {exercise.cycles===1?'load':'loads'}</span>
          </div>
          {!finished&&<>
            <div className={styles.alignment} data-ready={ready}><span>Tip height <b>{tip.y.toFixed(1)} m</b></span><span>Target offset <b>{offset.toFixed(1)} m</b></span></div>
            <details className={styles.poseHint}><summary>Show example angles</summary>
              <p>Boom {hint.boom}°, stick {hint.stick}°, bucket {hint.bucket}°, swing {hint.swing}°.</p>
              <p>To haul, lift the boom to about 32° before swinging. Set the stick to 71°, swing to 90°, then open the bucket to −25° over the bed.</p>
            </details>
          </>}
          <button className={styles.transfer} type="button" disabled={finished} data-ready={ready} onClick={()=>dispatch({ type: 'transfer' })}>
            <ArrowDownToLine size={17} aria-hidden="true"/>{holding?'Dump soil':'Scoop soil'}
          </button>
          <label className={styles.auto}><input type="checkbox" checked={auto} onChange={()=>dispatch({ type: 'toggle-auto' })}/> Dump automatically when opening over the truck</label>
          <p role="status">{contactText || message || (ready ? 'The bucket is ready to dump.' : 'Lower the cutting edge and curl back to dig.')}</p>
        </div>
      </div>
    </div>
    <p className={styles.note}>Boom and stick lengths and joint limits use the game configuration. The practice yard models bucket contact, loose soil and truck loading with simplified physics.</p>
  </section>;
}
