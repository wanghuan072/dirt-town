'use client';

import {Download, Layers3, Plus, Trash2} from 'lucide-react';
import {useStoredState} from '@/lib/browser/use-stored-state';
import {saveFile} from '@/lib/browser/files';
import type {RoadSoil} from '@/lib/data/road-materials';
import {looseCutVolume,looseFillVolume,roadProfile,type Station} from '@/lib/tools/road-profile';
import {format, GradeStatus, ProfileChart} from './RoadProfileChart';
import styles from '@/style/page/tools/workshop.module.css';

const templates={
  'Multi-segment road':[{distance:0,ground:10,target:10},{distance:25,ground:11,target:12},{distance:50,ground:15,target:14},{distance:75,ground:15,target:16}],
  Ramp:[{distance:0,ground:10,target:10},{distance:20,ground:11,target:13},{distance:25,ground:13,target:13}],
  'Flat platform':[{distance:0,ground:10,target:11},{distance:10,ground:11,target:11},{distance:20,ground:12,target:11}],
};
const columns=[['distance','Station'],['ground','Ground'],['target','Design']] as const;

type Plan = {
  width:number;mode:keyof typeof templates;stations:Station[];
  cutSoil?:string;fillSoil?:string;reduction?:number|null;lift?:number|null;
};

const volume=(value:number|null)=>value===null?'—':format(value)+' m³';

export default function RoadPlanner({soils,rollerDepth}:{soils:RoadSoil[];rollerDepth:number}){
  const [plan,setPlan]=useStoredState<Plan>(
    'dirt-town:road-profile',{width:5,mode:'Multi-segment road',stations:templates['Multi-segment road']},
  );
  const result=roadProfile(plan.stations,plan.width);
  const cutSlug=plan.cutSoil==='roadmix'?'gravel':plan.cutSoil;
  const fillSlug=plan.fillSoil==='roadmix'?'gravel':plan.fillSoil;
  const cutSoil=soils.find(soil=>soil.slug===cutSlug);
  const fillSoil=soils.find(soil=>soil.slug===fillSlug);
  const swell=cutSoil?.swell??null;
  const reduction=plan.reduction??null;
  const lift=plan.lift??null;
  const validReduction=reduction===null||(reduction>=0&&reduction<100);
  const validLift=lift===null||(Number.isFinite(lift)&&lift>0);
  const looseCut=result?looseCutVolume(result.cut,swell):null;
  const looseFill=result?looseFillVolume(result.fill,reduction):null;
  const soilField=(key:'cutSoil'|'fillSoil',label:string)=><label>{label}
    <select value={(key==='cutSoil'?cutSlug:fillSlug)??''} onChange={event=>setPlan({...plan,[key]:event.target.value})}>
      <option value="">Choose material</option>{soils.map(soil=><option key={soil.slug} value={soil.slug}>{soil.title}</option>)}
    </select></label>;
  const setField=(index:number,key:keyof Station,value:number)=>setPlan({...plan,stations:plan.stations.map(
    (station,i)=>i===index?{...station,[key]:value}:station,
  )});
  const last=plan.stations.at(-1)!;
  const steepest=result?.segments.reduce((max,segment)=>Math.max(max,Math.abs(segment.grade)),0);
  return <section id="earthworks" className={styles.workSection} aria-labelledby="earthworks-title">
    <div className={styles.sectionTitle}><Layers3 aria-hidden="true"/><div><h2 id="earthworks-title">Cut &amp; fill</h2>
      <p>Compare measured ground and design levels at each station.</p></div></div>
    <div className={styles.workGrid}>
      <div className={styles.card}><h3>Station inputs</h3>
        <div className={styles.fields}>
          <label>Template<select value={plan.mode} onChange={event=>{
            const mode=event.target.value as keyof typeof templates;
            setPlan({...plan,mode,stations:templates[mode]});
          }}>{Object.keys(templates).map(mode=><option key={mode}>{mode}</option>)}</select></label>
          <label>Formation width (m)<input type="number" min=".1" step="any" value={Number.isFinite(plan.width)?plan.width:''}
            onChange={event=>setPlan({...plan,width:event.currentTarget.valueAsNumber})}/></label>
        </div>
        <div className={styles.table}><table><thead><tr>{columns.map(([key,label])=><th scope="col" key={key}>{label} (m)</th>)}
          <th scope="col"><span className={styles.srOnly}>Remove</span></th></tr></thead>
          <tbody>{plan.stations.map((station,i)=><tr key={i}>{columns.map(([key,label])=><td key={key}><input
            aria-label={label+' at station '+(i+1)} type="number" step="any" value={Number.isFinite(station[key])?station[key]:''}
            onChange={event=>setField(i,key,event.currentTarget.valueAsNumber)}/></td>)}
            <td><button className={styles.iconButton} type="button" aria-label={'Remove station '+(i+1)} disabled={plan.stations.length<=2}
              onClick={()=>setPlan({...plan,stations:plan.stations.filter((_,index)=>i!==index)})}><Trash2 size={17} aria-hidden="true"/></button></td>
          </tr>)}</tbody></table></div>
        <div className={styles.actions}><button type="button" disabled={plan.stations.length>=50} onClick={()=>
          setPlan({...plan,stations:[...plan.stations,{...last,distance:(Number.isFinite(last.distance)?last.distance:0)+10}]})}>
          <Plus size={17} aria-hidden="true"/> Add station</button>
          <button type="button" disabled={!result} onClick={()=>saveFile('dirt-town-road-profile.csv',
            'Distance (m),Measured elevation (m),Design elevation (m)\n'+plan.stations.map(p=>[p.distance,p.ground,p.target].join(',')).join('\n'),
            'text/csv')}><Download size={17} aria-hidden="true"/> Export stations CSV</button></div>
      </div>
      <div className={styles.card}>
        <div className={styles.cardHead}><h3>Earthwork quantities</h3>{steepest!==undefined&&<GradeStatus grade={steepest}/>}</div>
        {result?<><dl className={styles.metrics}>
          <div><dt>In-place cut</dt><dd>{format(result.cut)} m³</dd></div><div><dt>Design fill</dt><dd>{format(result.fill)} m³</dd></div>
          <div><dt>Geometric balance (fill − cut)</dt><dd>{format(result.fill-result.cut)} m³</dd></div>
        </dl><ProfileChart stations={plan.stations}/></>
        :<p role="status" className={styles.empty}>Enter elevations, a positive width and strictly increasing, nonnegative station distances.</p>}
        <p className={styles.note}>The profile uses a constant formation width and straight lines between stations.</p>
      </div>
    </div>
    <div className={styles.workGrid}>
      <div className={styles.card}><h3>Material &amp; placement inputs</h3>
        <div className={styles.fields}>
          {soilField('cutSoil','Excavated material')}{soilField('fillSoil','Fill material')}
          <label>Measured volume reduction (%)<input type="number" min="0" step="any" value={reduction??''}
            aria-invalid={!validReduction} aria-describedby="reduction-help"
            onChange={event=>setPlan({...plan,reduction:Number.isFinite(event.currentTarget.valueAsNumber)?event.currentTarget.valueAsNumber:null})}/></label>
          <label>Planned lift thickness (m)<input type="number" min="0" step="any" value={lift??''}
            aria-invalid={!validLift}
            onChange={event=>setPlan({...plan,lift:Number.isFinite(event.currentTarget.valueAsNumber)?event.currentTarget.valueAsNumber:null})}/></label>
        </div>
        <p id="reduction-help" className={styles.note}>{validReduction
          ?'Optional. Measure the drop in volume for the same fill material in-game. Enter (loose volume − placed volume) ÷ loose volume × 100.'
          :'Enter a measured reduction from 0% up to, but below, 100%.'}</p>
        {!validLift&&<p className={styles.note}>Enter a lift thickness greater than zero.</p>}
      </div>
      <div className={styles.card}><h3>Loose material &amp; compaction</h3>
        <dl className={styles.metrics} aria-live="polite">
          <div><dt>Loose cut estimate</dt><dd>{volume(looseCut)}</dd></div>
          <div><dt>Loose fill required</dt><dd>{volume(looseFill)}</dd></div>
        </dl>
        <p className={styles.note}>{swell===null?'Choose an excavated material to apply its game-configured swell.'
          :'Configured swell '+format(swell*100)+'%. Loose cut = in-place cut × '+format(1+swell)+'.'}</p>
        <p className={styles.note}>Loose fill uses the measured reduction above. The configuration does not specify a pressure-to-volume conversion.</p>
        <dl className={styles.metrics}>
          <div><dt>Fill compaction pressure parameter</dt><dd>{fillSoil?.pressurePa!=null?format(fillSoil.pressurePa/1000)+' kPa':'—'}</dd></div>
          <div><dt>Roller configuration depth</dt><dd>{format(rollerDepth)} m</dd></div>
        </dl>
        {fillSoil?.vibratedPackingCap!=null&&<p className={styles.note}>Configured vibrated packing cap {format(fillSoil.vibratedPackingCap)} (packing index).</p>}
        {fillSoil?.packingCap!=null&&<p className={styles.note}>Configured packing cap {format(fillSoil.packingCap)} (packing index).</p>}
        {lift!==null&&validLift&&<p className={styles.note} role="status">{lift>rollerDepth
          ? 'This lift is thicker than the roller’s configured compaction depth.'
          : 'This lift is within the roller’s configured depth. Actual compaction depends on the material and conditions.'}</p>}
      </div>
    </div>
    {result&&<details className={styles.card}><summary>Segment breakdown · {result.segments.length} segments</summary>
      <div className={styles.table}><table><thead><tr><th scope="col">Station range</th><th scope="col">Design grade</th><th scope="col">In-place cut</th><th scope="col">Loose cut</th><th scope="col">Design fill</th></tr></thead>
        <tbody>{result.segments.map(segment=><tr key={segment.start}><th scope="row">{format(segment.start)}–{format(segment.end)} m</th>
          <td>{format(segment.grade)}% <GradeStatus grade={segment.grade}/></td>
          <td>{volume(segment.cut)}</td><td>{volume(looseCutVolume(segment.cut,swell))}</td><td>{volume(segment.fill)}</td></tr>)}</tbody></table></div>
    </details>}
  </section>;
}
