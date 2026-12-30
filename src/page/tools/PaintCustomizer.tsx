'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { Link2, RotateCcw } from 'lucide-react';
import { machines } from '@/lib/data/game';
import { fees, palette, panels } from '@/lib/data/paint';
import type { PaintGeometry } from '@/lib/data/paint-geometry';
import { useStoredState } from '@/lib/browser/use-stored-state';
import { readShare, shareUrl } from '@/lib/browser/files';
import styles from '@/style/page/tools/paint.module.css';

const Studio=dynamic(()=>import('./PaintStudio'),{
  ssr:false, loading:()=> <div className={styles.stagePlaceholder} role="status">Loading 3D preview…</div>,
});

type Scheme={machine:string;colors:Record<string,string>};
const initial:Scheme={machine:'excavator',colors:{}};
const paintable=machines.filter(machine=>Object.hasOwn(panels,machine.slug));
const money=new Intl.NumberFormat('en-US');
const panelName=(key:string)=>key.replaceAll('_',' ');

const validColor=(color:string)=>typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color);
function readScheme(hash:string):Scheme|undefined {
  const value=readShare(hash) as Partial<Scheme>|null;
  if(!value){
    const slug=hash.slice(1);
    return Object.hasOwn(panels,slug)?{machine:slug,colors:{}}:undefined;
  }
  if(typeof value.machine!=='string'||!Object.hasOwn(panels,value.machine)||!value.colors||typeof value.colors!=='object')return;
  const defaults=panels[value.machine];
  return {machine:value.machine,colors:Object.fromEntries(Object.entries(value.colors).filter(([key,color])=>Object.hasOwn(defaults,key)&&validColor(color)))};
}

export default function PaintCustomizer({geometry}:{geometry:PaintGeometry}) {
  const [scheme,setScheme]=useStoredState('dirt-town:paint',initial,readScheme);
  const [panel,setPanel]=useState('');
  const [message,setMessage]=useState('');
  const machine=paintable.find(item=>item.slug===scheme.machine)??paintable[0];
  const defaults=panels[machine.slug];
  const selected=Object.hasOwn(defaults,panel)?panel:Object.keys(defaults)[0];
  const colors=useMemo(()=>{
    const custom=Object.entries(scheme.colors??{}).filter(([key,color])=>Object.hasOwn(defaults,key)&&validColor(color));
    return {...defaults,...Object.fromEntries(custom)};
  },[defaults,scheme.colors]);
  const changed=Object.entries(colors).filter(([key,color])=>defaults[key]!==color);
  const [saved,setSaved]=useStoredState<string[]>('dirt-town:your-colours',[]);
  const [garage,setGarage]=useStoredState<Scheme[]>('dirt-town:paint-garage',[]);
  const [hex,setHex]=useState('');
  const active=colors[selected];
  const custom=changed.some(([,color])=>!palette.includes(color));
  const bike=machine.slug==='dirt-bike';
  const price=changed.length*fees.panel+new Set(changed.map(([,color])=>color)).size*fees.color;

  function mix(event:React.MouseEvent<HTMLDivElement>) {
    const rect=event.currentTarget.getBoundingClientRect();
    const x=(event.clientX-rect.left)/rect.width*2-1,y=(event.clientY-rect.top)/rect.height*2-1;
    const h=(Math.atan2(x,-y)*3/Math.PI+6)%6;
    const s=Math.min(1,Math.hypot(x,y));
    setColor('#'+[0,4,2].map(offset=>{
      const k=(offset+h)%6;
      return Math.round(255*(1-s*Math.max(0,Math.min(1,k,4-k)))).toString(16).padStart(2,'0');
    }).join(''));
  }
  function setColor(color:string) {
    setHex('');
    setMessage('');
    setScheme({machine:machine.slug,colors:{...scheme.colors,[selected]:color}});
  }
  return <section className={styles.workshop} aria-label="Paint customizer workspace">
    <div className={styles.preview}>
      <div className={styles.heading}>
        <h2>{machine.title}</h2>
        <span>{Object.keys(defaults).length} paintable panels</span>
      </div>
      <Studio key={machine.slug} machine={machine.slug} title={machine.title} geometry={geometry} colors={colors} onPanel={setPanel}/>
    </div>

    <aside className={styles.settings} aria-labelledby="paint-settings">
      <div className={styles.inspector}>
        <h2 id="paint-settings">Paint settings</h2>
        <div className={styles.selectors}><label>Machine
          <select value={machine.slug} onChange={event=>{
            setPanel('');setHex('');setMessage('');setScheme(garage.find(x=>x.machine===event.target.value)??{machine:event.target.value,colors:{}});
          }}>{paintable.map(item=><option key={item.slug} value={item.slug}>{item.title}</option>)}</select>
        </label>
        <label>Panel
          <select value={selected} onChange={event=>setPanel(event.target.value)}>
            {Object.keys(defaults).map(key=><option value={key} key={key}>{panelName(key)}</option>)}
          </select>
        </label>
        </div>
        <div className={styles.paletteHead}>
          <h3>Forward Station palette</h3>
          <span><i aria-hidden="true" style={{background:colors[selected]}}/>{colors[selected]}</span>
        </div>
        <div className={styles.swatches} role="group" aria-label="Forward Station paint colors">
          {palette.map((color,i)=><button key={color} type="button" title={color} aria-label={'Swatch '+(i+1)+' '+color}
            aria-pressed={colors[selected]===color} style={{'--swatch':color} as React.CSSProperties}
            onClick={()=>setColor(color)}/>)}
        </div>
        <div className={styles.paletteHead}><h3>Your Colours</h3><span>{saved.length} saved</span></div>
        <div className={styles.mixer}>
        <div className={styles.colourWheel} aria-hidden="true" onPointerDown={event=>event.currentTarget.setPointerCapture(event.pointerId)}
          onPointerMove={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))mix(event);}}
          onClick={mix}/>
        <div className={styles.channels}><label>Colour<input type="color" value={active} onChange={e=>setColor(e.target.value)}/></label>
        <label>HEX<input value={hex||active} maxLength={7} onFocus={e=>e.target.select()} onBlur={()=>setHex('')} onChange={e=>{
          const raw=e.target.value.toLowerCase(),color=raw.startsWith('#')?raw:'#'+raw;
          if(validColor(color))setColor(color);else setHex(raw);
        }}/></label>
        {(['R','G','B'] as const).map((channel,i)=><label key={channel}>{channel}<input type="number" min="0" max="255" value={parseInt(active.slice(i*2+1,i*2+3),16)} onChange={e=>setColor(active.slice(0,i*2+1)+Math.max(0,Math.min(255,Math.trunc(Number(e.target.value)))).toString(16).padStart(2,'0')+active.slice(i*2+3))}/></label>)}
        </div></div>
        <div className={styles.swatches}>{saved.map(color=><button key={color} type="button" title={color} aria-label={'Use '+color} style={{'--swatch':color} as React.CSSProperties} onClick={()=>setColor(color)}/>)}</div>
        <div className={styles.actions}>
          <button onClick={()=>setSaved(saved.includes(active)?saved.filter(x=>x!==active):[active,...saved])}>{saved.includes(active)?'Remove colour':'Save colour'}</button>
          <button onClick={()=>{setGarage([scheme,...garage].slice(0,30));setMessage('Saved a copy in this browser.');}}>Save scheme</button>
        </div>
        {garage.length>0&&<label>Saved schemes (latest 30)<select value="" onChange={e=>{setScheme(garage[Number(e.target.value)]);setPanel('');setHex('');}}><option disabled value="">Load a copy</option>{garage.map((item,i)=><option key={i} value={i}>{i+1}. {item.machine} · {Object.values(item.colors).join(' ')||'Factory'}</option>)}</select></label>}
        {bike&&<p>Bike preview uses the 1.43 m wheelbase and 0.33 m wheel radius. Shapes, panel boundaries and starting colours are illustrative.</p>}
      </div>
      <div className={styles.estimate}>
        <dl><div><dt>Estimated cost</dt><dd>{custom||bike?'Check shop':money.format(price)}</dd></div>
          <div><dt>Changed panels</dt><dd>{changed.length}</dd></div></dl>
        <details><summary>How paint fees work</summary>
        <p>Launch palette · {fees.panel} per changed panel and {fees.color} per distinct new color.</p>
        <p>Build 27535554 · 5,000 for a first mix and 500 per repaint. Saved colours here do not indicate in-game purchases. Check the final quote in-game.</p></details>
        <div className={styles.actions}>
          <button type="button" onClick={()=>{setScheme({machine:machine.slug,colors:{}});setMessage('Factory colors restored.');}}>
            <RotateCcw size={16} aria-hidden="true"/> Restore factory colors
          </button>
          <button type="button" onClick={()=>{
            void navigator.clipboard.writeText(shareUrl({machine:machine.slug,colors:Object.fromEntries(changed)}))
              .then(()=>setMessage('Scheme link copied.')).catch(()=>setMessage('Clipboard unavailable.'));
          }}><Link2 size={16} aria-hidden="true"/> Copy share link</button>
        </div>
        <p role="status">{message||'Your scheme is saved in this browser.'}</p>
      </div>
    </aside>
  </section>;
}
