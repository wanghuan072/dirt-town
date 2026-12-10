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

function readScheme(hash:string):Scheme|undefined {
  const value=readShare(hash) as Partial<Scheme>|null;
  if(!value){
    const slug=hash.slice(1);
    return Object.hasOwn(panels,slug)?{machine:slug,colors:{}}:undefined;
  }
  if(typeof value.machine!=='string'||!Object.hasOwn(panels,value.machine)||!value.colors||typeof value.colors!=='object')return;
  const defaults=panels[value.machine];
  return {machine:value.machine,colors:Object.fromEntries(Object.entries(value.colors).filter(([key,color])=>Object.hasOwn(defaults,key)&&palette.includes(color)))};
}

export default function PaintCustomizer({geometry}:{geometry:PaintGeometry}) {
  const [scheme,setScheme]=useStoredState('dirt-town:paint',initial,readScheme);
  const [panel,setPanel]=useState('');
  const [message,setMessage]=useState('');
  const machine=paintable.find(item=>item.slug===scheme.machine)??paintable[0];
  const defaults=panels[machine.slug];
  const selected=Object.hasOwn(defaults,panel)?panel:Object.keys(defaults)[0];
  const colors=useMemo(()=>{
    const custom=Object.entries(scheme.colors??{}).filter(([key,color])=>Object.hasOwn(defaults,key)&&palette.includes(color));
    return {...defaults,...Object.fromEntries(custom)};
  },[defaults,scheme.colors]);
  const changed=Object.entries(colors).filter(([key,color])=>defaults[key]!==color);
  const price=changed.length*fees.panel+new Set(changed.map(([,color])=>color)).size*fees.color;

  function setColor(color:string) {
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
        <label>Machine
          <select value={machine.slug} onChange={event=>{
            setPanel('');setMessage('');setScheme({machine:event.target.value,colors:{}});
          }}>{paintable.map(item=><option key={item.slug} value={item.slug}>{item.title}</option>)}</select>
        </label>
        <label>Panel
          <select value={selected} onChange={event=>setPanel(event.target.value)}>
            {Object.keys(defaults).map(key=><option value={key} key={key}>{panelName(key)}</option>)}
          </select>
        </label>
        <div className={styles.paletteHead}>
          <h3>Forward Station palette</h3>
          <span><i aria-hidden="true" style={{background:colors[selected]}}/>{colors[selected]}</span>
        </div>
        <div className={styles.swatches} role="group" aria-label="Forward Station paint colors">
          {palette.map((color,i)=><button key={color} type="button" title={color} aria-label={'Swatch '+(i+1)+' '+color}
            aria-pressed={colors[selected]===color} style={{'--swatch':color} as React.CSSProperties}
            onClick={()=>setColor(color)}/>)}
        </div>
      </div>
      <div className={styles.estimate}>
        <dl><div><dt>Estimated cost</dt><dd>{money.format(price)}</dd></div>
          <div><dt>Changed panels</dt><dd>{changed.length}</dd></div></dl>
        <p>{fees.panel} per changed panel and {fees.color} per distinct new color. Check the final quote in-game.</p>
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
