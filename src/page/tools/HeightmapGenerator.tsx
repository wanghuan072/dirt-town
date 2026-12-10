'use client';
import {useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import {useStoredState} from '@/lib/browser/use-stored-state';
import {downloadBlob,readShare,shareUrl} from '@/lib/browser/files';
import {grayscalePng} from '@/lib/tools/grayscale-png';
import styles from '@/style/page/tools/tools.module.css';

const Viewer=dynamic(()=>import('./ModelViewer'),{ssr:false,loading:()=> <p role="status">Loading 3D preview…</p>});
const types=['Mountain','Valley','Quarry','Dunes','Island','Plains'];
const sizes=[128,256,512,1024];
const initial={type:'Valley',seed:2481,size:256,height:48,roughness:.65,detail:4,smoothing:.7};
type Settings=typeof initial;
type Preview={pixels:Uint8Array;size:number;height:number};
function readSettings(hash:string):Settings|undefined {
  const input=readShare(hash) as Partial<Settings>|null;
  if(!input||!types.includes(input.type??'')||!sizes.includes(input.size??0))return;
  const {seed,height,roughness,detail,smoothing}=input;
  if(typeof seed!=='number'||!Number.isSafeInteger(seed)||Math.abs(seed)>2147483647||
     typeof height!=='number'||!(height>=1&&height<=150)||
     typeof roughness!=='number'||!(roughness>=0&&roughness<=1)||
     typeof detail!=='number'||!Number.isInteger(detail)||detail<1||detail>7||
     typeof smoothing!=='number'||!(smoothing>=0&&smoothing<=2))return;
  return input as Settings;
}

export default function HeightmapGenerator() {
  const [settings,setSettings]=useStoredState('dirt-town:heightmap',initial,readSettings);
  const [preview,setPreview]=useState<Preview>();
  const [showModel,setShowModel]=useState(false);
  const [status,setStatus]=useState('');
  const [failed,setFailed]=useState(false);
  const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const worker=new Worker('/workers/terrain.js');
    worker.onmessage=(event:MessageEvent<Uint8Array>)=>{setFailed(false);setPreview({pixels:event.data,size:settings.size,height:settings.height});};
    worker.onerror=()=>{setFailed(true);setPreview(undefined);};
    worker.postMessage(settings);
    return ()=>worker.terminate();
  },[settings]);
  useEffect(()=>{
    const ctx=canvas.current?.getContext('2d');
    if(!preview||!ctx)return;
    const image=ctx.createImageData(preview.size,preview.size);
    preview.pixels.forEach((pixel,index)=>{
      const offset=index*4;
      image.data[offset]=pixel;image.data[offset+1]=pixel;image.data[offset+2]=pixel;image.data[offset+3]=255;
    });
    ctx.putImageData(image,0,0);
  },[preview,showModel]);
  const sliders=[
    ['height','Elevation range (m)',1,150,1],['roughness','Roughness',0,1,.01],
    ['detail','Detail layers',1,7,1],['smoothing','Smoothing',0,2,.05],
  ] as const;
  return <section className={styles.panel}><div className={styles.split}>
    <div><h2>Terrain settings</h2><div className={styles.fields}>
      <label>Terrain type<select value={settings.type} onChange={e=>setSettings({...settings,type:e.target.value})}>{types.map(type=><option key={type}>{type}</option>)}</select></label>
      <label>Image size<select value={settings.size} onChange={e=>setSettings({...settings,size:Number(e.target.value)})}>{sizes.map(size=><option value={size} key={size}>{size} × {size}</option>)}</select></label>
      <label>Seed<input type="number" min="-2147483647" max="2147483647" step="1" value={settings.seed} onChange={e=>{const seed=e.target.valueAsNumber;if(Number.isSafeInteger(seed)&&Math.abs(seed)<=2147483647)setSettings({...settings,seed});}}/></label>
    </div><div className={styles.actions}><button onClick={()=>setSettings({...settings,seed:crypto.getRandomValues(new Uint32Array(1))[0]>>>1})}>Randomize seed</button><button onClick={()=>setSettings(initial)}>Restore defaults</button></div>
    <div className={styles.fields}>{sliders.map(([key,label,min,max,step])=><label key={key}>{label} <output>{settings[key]}</output><input aria-label={label} type="range" min={min} max={max} step={step} value={settings[key]} onChange={e=>setSettings({...settings,[key]:Number(e.target.value)})}/></label>)}</div>
    <h3>Site Editor compatibility</h3><p>The community editor reference describes a grayscale terrain layer with low and high settings. This generator exports an 8-bit grayscale PNG for terrain design. Accepted file sizes, bit depth and orientation have yet to be tested in Dirt Town.</p><a href="https://wikily.gg/dirt-town/site-editor">Community Site Editor reference ↗</a></div>
    <div><h2>Terrain preview</h2>
      <div className={styles.actions}><button aria-pressed={!showModel} onClick={()=>setShowModel(false)}>2D heightmap</button><button aria-pressed={showModel} onClick={()=>setShowModel(true)}>3D terrain</button></div>
      {failed&&<p role="status">Terrain rendering failed. Change a setting to try again.</p>}
      {!preview&&!failed&&<p role="status">Generating heightmap…</p>}
      {preview&&(showModel?<Viewer terrain={preview}/>:<canvas className={styles.heightmapCanvas} ref={canvas} width={preview.size} height={preview.size} aria-label="Grayscale heightmap preview"/>)}
      {preview&&<p>Black: 0 m · White: {preview.height} m · {preview.size} × {preview.size} px</p>}
      <div className={styles.actions}><button disabled={!preview} onClick={()=>{if(!preview)return;void grayscalePng(preview.pixels,preview.size).then(blob=>downloadBlob('dirt-town-heightmap.png',blob)).catch(()=>setStatus('PNG export is unavailable in this browser.'));}}>Download grayscale PNG</button><button onClick={()=>{void navigator.clipboard.writeText(shareUrl(settings)).then(()=>setStatus('Settings link copied.')).catch(()=>setStatus('Clipboard unavailable.'));}}>Copy settings link</button></div>
      <p role="status">{status||'Terrain settings are saved in this browser.'}</p>
    </div></div>
  </section>;
}
