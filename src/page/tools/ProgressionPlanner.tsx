'use client';
import {deliveryBudget} from '@/lib/tools/calculations';
import {useState} from 'react';
import {attachments,machines,materials,missions,regions,number} from '@/lib/data/game';
import {useMissionProgress} from '@/page/content/MissionCheck';
import {useStoredState} from '@/lib/browser/use-stored-state';
import {readShare,shareUrl} from '@/lib/browser/files';
import styles from '@/style/page/tools/tools.module.css';

const fleetDefaults={count:0,quantity:1,quote:'',recovery:'',recoveryType:'None'};
const defaultPlan={...fleetDefaults,region:'flower-hill',cash:0,goal:'Mission Completion',machine:'single-drum-roller',ore:'azurite',owned:[] as string[],gear:[] as string[]};
const saleMaterials=materials.filter(item=>item.slug!=='roadmix'&&item.price!==null&&item.price>0);
const goals=['Mission Completion','Mining','Road Building','Equipment Collection'];
const readPlan=(hash:string)=>{
  const value=readShare(hash) as Partial<typeof defaultPlan>|null;
  if(!value||value.region!=='badlands'&&!regions.some(x=>x.slug===value.region)||!goals.includes(value.goal??'')||typeof value.cash!=='number'||!Number.isFinite(value.cash)||value.cash<0||!Array.isArray(value.owned)||!Array.isArray(value.gear)||!materials.some(x=>x.slug===value.ore&&x.price!==null&&x.price>0)||!machines.some(x=>x.slug===value.machine))return;
  return {...defaultPlan,...value,owned:value.owned.filter(slug=>machines.some(x=>x.slug===slug)),gear:value.gear.filter(slug=>attachments.some(x=>x.slug===slug))};
};
export default function ProgressionPlanner() {
  const [saved,setPlan]=useStoredState('dirt-town:progression',defaultPlan,readPlan);
  const plan={...defaultPlan,...saved};
  const progress=useMissionProgress();
  const completed=progress?.completed??{};
  const [shopping]=useStoredState<string[]>('dirt-town:shopping',[]);
  const [status,setStatus]=useState('');
  const sites=[...regions,{slug:'badlands',title:'Badlands',points:machines.filter(x=>x.sites.includes('Badlands')).map(x=>[x.title,'Machines',null,null,'/machines/'+x.slug] as const)}];
  const region=sites.find(x=>x.slug===plan.region)!;
  const machine=machines.find(x=>x.slug===plan.machine);
  const ore=saleMaterials.find(x=>x.slug===(plan.ore==='roadmix'?'gravel':plan.ore));
  const planned=attachments.filter(item=>shopping.includes(item.slug)&&item.available!==false&&item.price!==null&&!plan.gear.includes(item.slug));
  const bike=machine?.slug==='dirt-bike';
  const units=plan.owned.includes(plan.machine)?0:Math.min(20,Math.max(1,Math.trunc(Number(plan.quantity)||1)));
  const count=Math.min(20,Math.max(0,Math.trunc(Number(plan.count)||0)));
  const {over,middle,delivery}=deliveryBudget(count,units,bike,Number(plan.quote));
  const paid=plan.recoveryType==='Quoted recovery';
  const recovery=paid?Math.max(0,Number(plan.recovery)||0):0;
  const missing=delivery===null||(paid&&(!Number.isFinite(recovery)||recovery<=0));
  const target=(machine?.price??0)*units+(delivery??0)+recovery;
  const total=target+planned.reduce((sum,item)=>sum+(item.price??0),0);
  const gap=Math.max(0,total-plan.cash);
  const valley=region.slug==='valley';
  const pending=missions.filter(x=>x.region===region.title&&!completed[x.slug]);
  const recommendations:Record<string,[string,string]>={'Mining':[valley?'Scout the ore route and estimate deliveries.':'Review Valley first to plan ore deliveries.','/guides/complete-beginners-guide#step-5'],'Road Building':['Lay out the road and calculate the grade.','/tools/grade-calculator'],'Equipment Collection':['Find compatible shop and site attachments.','/tools/attachment-finder'],'Mission Completion':[region.slug==='badlands'?'Check starting equipment.':'Work through the next incomplete site mission.',pending[0]?'/missions#'+pending[0].slug:region.slug==='badlands'?'/interactive-map#badlands':'/missions']};
  const [next,link]=recommendations[plan.goal];
  const toggle=(items:string[],slug:string)=>items.includes(slug)?items.filter(x=>x!==slug):[...items,slug];
  return <section className={styles.panel+' '+styles.plan}>
  <div className={styles.fleet}>
    <div><strong>Site capacity</strong><span>{count} / 20 on site</span></div>
    <div className={styles.slots} aria-hidden="true">{Array.from({length:20},(_,i)=><i key={i} data-state={i<count?'owned':!bike&&i<count+units?'order':'empty'}/>)}</div>
    <small>{bike?'Dirt bikes use no slots':units+' planned'} · {Math.max(0,20-count-(bike?0:units))} free after delivery</small>
  </div>
  <details><summary>Delivery fees and purchase rules</summary>
    <p>Count vehicles and trailers together. Dirt bikes are exempt. Slots 1–8 cost 200 each and slot 20 costs 1,000. Enter the combined in-game quote for deliveries 9–19.</p>
    <p>Owned equipment is excluded. Clear its checkbox to order additional units. The budget uses launch prices, the Track Feeder listing from build 27290801 and delivery rules from build 27535554. See <a href="/interactive-map#badlands">Badlands starting equipment</a>.</p>
  </details>
  <div className={styles.split}><div><h2>Your operation</h2><div className={styles.fields}>
    <label>Current site<select value={plan.region} onChange={e=>setPlan({...plan,region:e.target.value,count:0,quote:'',recoveryType:'None',recovery:''})}>{sites.map(x=><option value={x.slug} key={x.slug}>{x.title}</option>)}</select></label>
    <label>Available funds<input type="number" min="0" value={plan.cash} onChange={e=>setPlan({...plan,cash:Math.max(0,Number(e.target.value)||0)})}/></label>
    <label>Goal<select value={plan.goal} onChange={e=>setPlan({...plan,goal:e.target.value})}>{goals.map(goal=><option key={goal}>{goal}</option>)}</select></label>
    <label>Purchase target<select value={plan.machine} onChange={e=>setPlan({...plan,machine:e.target.value,quote:''})}>{machines.filter(x=>x.price!==null||x.slug==='dirt-bike').map(x=><option value={x.slug} key={x.slug}> {x.title}{x.slug==='dirt-bike'?' (delivery only)':''}</option>)}</select></label>
    <label>Vehicles and trailers on site<input type="number" min="0" max="20" value={count} onChange={e=>setPlan({...plan,count:Number(e.target.value),quote:''})}/></label>
    <label>New deliveries<input type="number" min="1" max="20" disabled={!units} value={units} onChange={e=>setPlan({...plan,quantity:Number(e.target.value),quote:''})}/></label>
    {!over&&middle>0&&<label>Quote for {middle} deliveries in slots 9–19<input type="number" min="0" value={plan.quote} onChange={e=>setPlan({...plan,quote:e.target.value})}/></label>}
    <label>Separate recovery or despawn<select value={plan.recoveryType} onChange={e=>setPlan({...plan,recoveryType:e.target.value,recovery:''})}>{['None','Within 50 m of Forward Station','Lone attachment','Dirt bike','Quoted recovery'].map(x=><option key={x}>{x}</option>)}</select></label>
    {paid&&<label>Recovery quote<input type="number" min="0" value={plan.recovery} onChange={e=>setPlan({...plan,recovery:e.target.value})}/></label>}
    {valley&&<label>Valley load-out material<select value={ore?.slug??defaultPlan.ore} onChange={e=>setPlan({...plan,ore:e.target.value})}>{saleMaterials.map(x=><option value={x.slug} key={x.slug}>{x.title}</option>)}</select></label>}
  </div><details><summary>Owned equipment</summary><div className={styles.checks}>{machines.filter(x=>x.available!==false).map(x=><label key={x.slug}><input type="checkbox" checked={plan.owned.includes(x.slug)} onChange={()=>setPlan({...plan,owned:toggle(plan.owned,x.slug)})}/> {x.title}</label>)}{attachments.filter(x=>x.available!==false).map(x=><label key={x.slug}><input type="checkbox" checked={plan.gear.includes(x.slug)} onChange={()=>setPlan({...plan,gear:toggle(plan.gear,x.slug)})}/> {x.title}</label>)}</div></details>
  </div><div><h2>Next step</h2><p><a href={link}>{next} →</a></p> {over?<p role="alert">This order exceeds the 20-vehicle site limit. Reduce deliveries or return a vehicle first.</p>:missing?<p role="status">Enter the missing in-game quote to calculate your total.</p>:<dl className={styles.stats}><div><dt>Delivery</dt><dd>{number(delivery)}</dd></div><div><dt>Recovery</dt><dd>{number(recovery)}</dd></div><div><dt>Planned spend</dt><dd>{number(total)}</dd></div><div><dt>Funding gap</dt><dd>{number(gap)}</dd></div>{valley&&ore?.price&&<div><dt>Gross Valley funding estimate</dt><dd>{number(Math.ceil(gap/ore.price),'t '+ore.title)}</dd></div>}</dl>}<h2>Site equipment</h2><ul className={styles.siteGear}>{region.points.filter(([,category,,,path])=>['Machines','Attachments'].includes(category)&&![...plan.owned,...plan.gear].some(slug=>path.endsWith('/'+slug))).map(([name,,, ,path])=><li key={name}><a href={path}>{name}</a></li>)}</ul><a href={'/interactive-map#'+region.slug}>{region.slug==='badlands'?'View starting lineup':'Open map and visit checklist'} →</a></div></div>
  {region.slug==='badlands'?<p>Only the December 7 starting lineup is confirmed here. No verified pins or mission checklist yet.</p>:<h2>Mission checklist</h2>}<div className={styles.checks}>{missions.filter(x=>x.region===region.title).map(x=><label key={x.slug}><input type="checkbox" checked={!!completed[x.slug]} onChange={event=>progress?.mark(x.slug,event.target.checked)}/> <a href={'/missions#'+x.slug}>{x.title}</a></label>)}</div>
  <div className={styles.actions}><button onClick={()=>{void navigator.clipboard.writeText(shareUrl(plan)).then(()=>setStatus('Plan link copied.')).catch(()=>setStatus('Clipboard unavailable.'));}}>Copy plan link</button><span role="status">{status||'Changes are saved in this browser.'}</span></div>
  </section>;
}
