'use client';
import {useEffect,useState} from 'react';
import {useStoredState} from '@/lib/browser/use-stored-state';
import {readShare,shareUrl} from '@/lib/browser/files';
import styles from '@/style/page/tools/tools.module.css';

const devices = ['Keyboard & mouse','Gamepad','Joystick'] as const;
const inputs = ['key','pad','stick'] as const;
const groupNames: Record<string,string> = {
  machines:'All machines',player:'On foot',excavator:'Excavator',dozer:'Crawler dozer',
  loader:'Wheel loader',mounts:'Mounts and attachments',feeder:'Track feeder',
};
type Input = typeof inputs[number];
type Binding = Partial<Record<Input | `${Input}_alt`,string|number>>;
type BindingGroups = Record<string,Record<string,Binding>>;
type Sheet = {
  group: string;
  device: number;
  dead: number;
  edits: Record<string,string>;
  previous?: string[];
};
const currentKeyboard: Record<string,Binding> = {
  travel:{key:'Up / Down'},travel_steer:{key:'Right / Left'},
  lift:{key:'K / I'},curl:{key:'J / L'},stick:{key:'S / W'},slew:{key:'D / A'},
  left_auxiliary:{key:'Q / E'},right_auxiliary:{key:'U / O'}
};
const initial: Sheet = {group:'excavator',device:0,dead:.1,edits:{}};
const oldLabels = ['Forward','Reverse','Left','Right','Brake','Attach / detach','Hold grade','Float'];
const readSheet = (hash:string) => readShare(hash) ?? undefined;
const actionLabel = (action:string) => action[0].toUpperCase()+action.slice(1).replaceAll('_',' ');
const bindingText = (value: string | number | undefined) => typeof value==='string' ? value : '';

function normalizeSheet(value: unknown, groups: BindingGroups): Sheet {
  if (!value || typeof value!=='object') return initial;
  const saved = value as Partial<Sheet> & { machine?: string; bindings?: unknown };
  const legacyGroups: Record<string,string> = {excavator:'excavator','crawler-dozer':'dozer','large-wheel-loader':'loader','track-feeder':'feeder'};
  const candidate = saved.group??(saved.machine&&legacyGroups[saved.machine]);
  const group = typeof candidate==='string'&&Object.hasOwn(groups,candidate) ? candidate : initial.group;
  const device = Number.isInteger(saved.device)&&inputs[saved.device!] ? saved.device! : initial.device;
  const dead = typeof saved.dead==='number'&&saved.dead>=0&&saved.dead<=.5 ? saved.dead : initial.dead;
  const edits = saved.edits&&typeof saved.edits==='object'
    ? Object.fromEntries(Object.entries(saved.edits).filter(([,text])=>typeof text==='string'&&text.length<=120))
    : {};
  const legacy = saved.previous??saved.bindings;
  const previous = Array.isArray(legacy)&&legacy.length===oldLabels.length&&legacy.every(text=>typeof text==='string')
    ? legacy.map(text=>text.slice(0,120))
    : undefined;
  return {group,device,dead,edits,previous};
}

export default function ControlSettings({ groups }: { groups: BindingGroups }) {
  const [saved,setConfig]=useStoredState<unknown>('dirt-town:controls',initial,readSheet);
  const config=normalizeSheet(saved,groups);
  const device=inputs[config.device];
  const [classic,setClassic]=useState(false);
  const excavatorKeys=config.group==='excavator'&&device==='key';
  const current=excavatorKeys&&!classic;
  const prefix=(current?'dec10:':'')+config.group+':'+device+':';
  const rows=Object.entries(current?currentKeyboard:groups[config.group]).filter(([action,binding])=>
    typeof binding[device]==='string'||typeof binding[`${device}_alt`]==='string'||Object.hasOwn(config.edits,prefix+action));
  const [live,setLive]=useState(false);
  const [axes,setAxes]=useState<number[]>([]),[buttons,setButtons]=useState<number[]>([]),[deviceName,setDeviceName]=useState('');
  const [message,setMessage]=useState('');
  useEffect(()=>{
    if(!live)return;
    const id=setInterval(()=>{
      const pad=Array.from(navigator.getGamepads?.()??[]).find(Boolean);
      setDeviceName(pad?.id??'');setAxes(pad?.axes.map(axis=>Number(axis.toFixed(3)))??[]);
      setButtons(pad?.buttons.flatMap((button,index)=>button.pressed?[index]:[])??[]);
    },80);
    return ()=>clearInterval(id);
  },[live]);
  const copy=(text:string)=>{void navigator.clipboard.writeText(text).then(()=>setMessage('Copied.')).catch(()=>setMessage('Clipboard unavailable.'));};
  const visual=(value:number)=>Math.sign(value)*Math.max(0,(Math.abs(value)-config.dead)/(1-config.dead));
  const curve=Array.from({length:41},(_,i)=>{const x=i/20-1;return (15+i*7.25)+','+(65-visual(x)*48);}).join(' ');
  const currentBinding = (action: string,binding: Binding) => config.edits[prefix+action]??bindingText(binding[device]);
  const copySheet=()=>copy(rows.map(([action,binding])=>{
    const alternate=bindingText(binding[`${device}_alt`]);
    return actionLabel(action)+': '+(currentBinding(action,binding)||'Unassigned')+(alternate?' (alternate: '+alternate+')':'');
  }).join('\n'));

  return <section className={styles.panel}><div className={styles.split}><div>
    <h2>Control bindings</h2>
    <p>December 10 excavator controls use WASD + Q/E on the left, IJKL + U/O on the right and arrows for travel. With the December 20 joystick gamepad layout, hold LB to dig. The December practice sheet covers the two levers and travel. Check individual axes and tool functions in Controls. Other tables show December 4 launch bindings. Edits are saved to this browser. Apply the bindings you want in the game’s Controls menu.</p>
    <div className={styles.fields}>
      <label>Control group<select value={config.group} onChange={event=>setConfig({...config,group:event.target.value})}>
        {Object.keys(groups).map(group=><option value={group} key={group}>{groupNames[group]??group}</option>)}
      </select></label>
       {excavatorKeys&&<label>Keyboard sheet<select value={classic?'old':'new'} onChange={e=>setClassic(e.target.value==='old')}><option value="new">December practice</option><option value="old">December 4 launch</option></select></label>}
      <label>Input device<select value={config.device} onChange={event=>setConfig({...config,device:Number(event.target.value)})}>
        {devices.map((label,i)=><option value={i} key={label}>{label}</option>)}
      </select></label>
    </div>
    <div className={styles.table}><table>
      <thead><tr><th scope="col">Action</th><th scope="col">Primary binding</th><th scope="col">Alternate</th></tr></thead>
      <tbody>{rows.map(([action,binding])=><tr key={action}>
        <th scope="row">{actionLabel(action)}</th>
        <td><input aria-label={actionLabel(action)} maxLength={120} value={currentBinding(action,binding)} placeholder="Unassigned"
          onChange={event=>setConfig({...config,edits:{...config.edits,[prefix+action]:event.target.value}})}/></td>
        <td>{bindingText(binding[`${device}_alt`])||'—'}</td>
      </tr>)}</tbody>
    </table></div>
    <div className={styles.actions}>
      <button onClick={()=>setConfig({...config,edits:Object.fromEntries(Object.entries(config.edits).filter(([key])=>!key.startsWith(prefix)))})}>Reset selected sheet</button>
      <button onClick={copySheet}>Copy bindings</button>
      <button onClick={()=>copy(shareUrl(config))}>Copy share link</button>
    </div>
    {message&&<p role="status">{message}</p>}
    {config.previous&&<details><summary>Previous worksheet</summary><dl>
      {config.previous.map((value,i)=><div key={oldLabels[i]}><dt>{oldLabels[i]}</dt><dd>{value||'Unassigned'}</dd></div>)}
    </dl></details>}
  </div><div><h2>Controller tester</h2><p>Connect a device and press a physical button to make it visible to the browser. Release the sticks to check center offset.</p>
    <button onClick={()=>setLive(!live)}>{live?'Stop testing':'Start live test'}</button>
    {live&&<div><p>{deviceName||'Waiting for controller input…'}</p><p>Pressed buttons: {buttons.join(', ')||'None'}</p>{axes.map((axis,i)=><p key={i}>Axis {i+1}: {axis.toFixed(3)} · adjusted {visual(axis).toFixed(3)}</p>)}</div>}
    <label>Preview dead zone {Math.round(config.dead*100)}% <input type="range" min="0" max=".5" step=".01" value={config.dead} onChange={event=>setConfig({...config,dead:Number(event.target.value)})}/></label>
    <svg className={styles.profile} viewBox="0 0 320 130" role="img" aria-label="Dead-zone response curve"><path d="M 15 65 H 305 M 160 10 V 120" fill="none" stroke="#899278"/><polyline points={curve} fill="none" stroke="#355a2b" strokeWidth="3"/></svg>

  </div></div></section>;
}
