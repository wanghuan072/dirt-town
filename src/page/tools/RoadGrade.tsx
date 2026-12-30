'use client';

import {useState} from 'react';
import {Copy, Download, Route} from 'lucide-react';
import {saveFile} from '@/lib/browser/files';
import {calculateRoad, type RoadInput} from '@/lib/tools/calculations';
import roadConfig from '@/data/game-config/roads.json';
import {GradeStatus, ProfileChart, format} from './RoadProfileChart';
import styles from '@/style/page/tools/workshop.module.css';

type Surface = keyof typeof roadConfig.surfaces | 'custom';
type RoadMaterial = {slug:string; title:string; density:number};
const initial = {length:100,start:20,end:26,interval:10,width:5,depth:.15,density:1800,capacity:10};
const surfaces:Record<Surface,string> = {
  dirt:'Dirt road', paved:'Paved road', path:'Dirt path', paved_path:'Paved path', rail:'Rail bed', custom:'Custom layer',
};
const fields = [
  ['length','Horizontal run (m)'], ['width','Formation width (m)'], ['start','Start elevation (m)'],
  ['end','End elevation (m)'], ['interval','Stake spacing (m)'], ['capacity','Haul capacity (m³)'],
] as const;

export default function RoadGrade({materials}:{materials:RoadMaterial[]}) {
  const [input,setInput]=useState<RoadInput>(initial);
  const [surface,setSurface]=useState<Surface>('dirt');
  const [materialSlug,setMaterialSlug]=useState('');
  const [copyStatus,setCopyStatus]=useState('');
  const field=(key:keyof RoadInput,label:string) => <label key={key}>{label}<input type="number" step="any"
    value={Number.isFinite(input[key])?input[key]:''}
    onChange={event=>setInput({...input,[key]:event.currentTarget.valueAsNumber})}/></label>;
  const layers=surface==='custom'
    ? [{material:materialSlug,depth:input.depth,density:input.density,title:materials.find(item=>item.slug===materialSlug)?.title??'Custom material'}]
    : roadConfig.surfaces[surface].layers.map(layer=>{
      const slug=layer.material==='roadmix'?'gravel':layer.material;
      const material=materials.find(item=>item.slug===slug);
      return {...layer,material:slug,title:material?.title??slug,density:material?.density??NaN};
    });
  const estimates=layers.map(layer=>({...layer,result:calculateRoad({...input,depth:layer.depth,density:layer.density})}));
  const result=estimates[0].result;
  const valid=Boolean(result&&estimates.every(layer=>layer.result));
  const csv=result?'Distance (m),Elevation (m)\n'+result.stakes.map(stake=>[stake.distance,stake.elevation].join(',')).join('\n'):'';
  return <section id="grade" className={styles.workSection} aria-labelledby="grade-title">
    <div className={styles.sectionTitle}><Route aria-hidden="true"/><div><h2 id="grade-title">Grade &amp; surfacing</h2><p>Set a straight run, lay out grade stakes and estimate material by layer.</p></div></div>
    <div className={styles.workGrid}>
      <div className={styles.card}><h3>Road dimensions</h3><div className={styles.fields}>{fields.map(([key,label])=>field(key,label))}</div>
        <h3>Surface profile</h3><label>Surface preset<select value={surface} onChange={event=>setSurface(event.target.value as Surface)}>
          {Object.entries(surfaces).map(([key,title])=><option value={key} key={key}>{title}</option>)}
        </select></label>
        {surface!=='custom'&&<p className={styles.note}>Launch configuration surface density {format(roadConfig.surfaces[surface].density)}. The layer takeoff uses nominal bulk density and geometric layer volume.</p>}
        {surface==='custom'&&<div className={styles.fields}><label>Material preset<select value={materialSlug} onChange={event=>{
          setMaterialSlug(event.target.value);
          const material=materials.find(item=>item.slug===event.target.value);
          if(material)setInput({...input,density:material.density});
        }}><option value="">Custom density</option>{materials.map(item=><option key={item.slug} value={item.slug}>{item.title}</option>)}</select></label>
          {field('depth','Layer depth (m)')}{field('density','Bulk density (kg/m³)')}</div>}
      </div>
      <div className={styles.card}>
        <div className={styles.cardHead}><h3>Elevation profile</h3>{valid&&result&&<GradeStatus grade={result.grade}/>}</div>
        {valid&&result?<><dl className={styles.metrics}>
          <div><dt>Grade</dt><dd>{format(result.grade)}%</dd></div><div><dt>Angle</dt><dd>{format(result.angle)}°</dd></div>
          <div><dt>Stakes</dt><dd>{result.stakes.length}</dd></div>
        </dl>
        <ProfileChart stations={result.stakes.map(stake=>({distance:stake.distance,target:stake.elevation}))}/>
        <h3>Material takeoff</h3><div className={styles.table}><table>
          <thead><tr><th scope="col">Layer</th><th scope="col">Depth</th><th scope="col">Volume</th><th scope="col">Mass</th><th scope="col">Trips</th></tr></thead>
          <tbody>{estimates.map(layer=><tr key={layer.material}><th scope="row">{layer.title}</th><td>{format(layer.depth)} m</td>
            <td>{format(layer.result!.volume)} m³</td><td>{format(layer.result!.weight)} t</td><td>{layer.result!.trips}</td></tr>)}</tbody>
        </table></div><p className={styles.note}>Layer volumes use horizontal area. Mass uses nominal bulk density. Trips are rounded up by volume for each material.</p></>
        :<p className={styles.empty} role="status">Enter valid dimensions, elevations and layer values. Use up to 1,000 stake intervals.</p>}
      </div>
    </div>
    {valid&&result&&<details className={styles.card}><summary>Stake schedule · {result.stakes.length} points</summary>
      <div className={styles.actions}><button type="button" onClick={()=>saveFile('dirt-town-grade.csv',csv,'text/csv')}><Download size={17} aria-hidden="true"/> Export stakes CSV</button>
        <button type="button" onClick={async()=>{
          try {
            await navigator.clipboard.writeText('Grade '+format(result.grade)+'%\n'+csv);
            setCopyStatus('Plan copied.');
          } catch {
            setCopyStatus('Clipboard unavailable. Use the CSV export.');
          }
        }}><Copy size={17} aria-hidden="true"/> Copy plan</button><span role="status">{copyStatus}</span>
      </div>
      <div className={styles.table}><table><thead><tr><th scope="col">Distance</th><th scope="col">Design elevation</th></tr></thead>
        <tbody>{result.stakes.map(stake=><tr key={stake.distance}><td>{format(stake.distance)} m</td><td>{format(stake.elevation)} m</td></tr>)}</tbody>
      </table></div>
    </details>}
  </section>;
}
