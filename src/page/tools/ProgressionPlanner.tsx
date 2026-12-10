'use client';
import {useState} from 'react';
import {attachments,machines,materials,missions,regions,number} from '@/lib/data/game';
import {useMissionProgress} from '@/page/content/MissionCheck';
import {useStoredState} from '@/lib/browser/use-stored-state';
import {readShare,shareUrl} from '@/lib/browser/files';
import styles from '@/style/page/tools/tools.module.css';

const defaultPlan={region:'flower-hill',cash:0,goal:'Mission Completion',machine:'single-drum-roller',ore:'azurite',owned:[] as string[],gear:[] as string[]};
const goals=['Mission Completion','Mining','Road Building','Equipment Collection'];
const readPlan=(hash:string)=>{
  const value=readShare(hash) as Partial<typeof defaultPlan>|null;
  if(!value||!regions.some(x=>x.slug===value.region)||!goals.includes(value.goal??'')||typeof value.cash!=='number'||!Number.isFinite(value.cash)||value.cash<0||!Array.isArray(value.owned)||!Array.isArray(value.gear)||!materials.some(x=>x.slug===value.ore&&x.price!==null&&x.price>0)||!machines.some(x=>x.slug===value.machine))return;
  return {...defaultPlan,...value,owned:value.owned.filter(slug=>machines.some(x=>x.slug===slug)),gear:value.gear.filter(slug=>attachments.some(x=>x.slug===slug))};
};
export default function ProgressionPlanner() {
  const [plan,setPlan]=useStoredState('dirt-town:progression',defaultPlan,readPlan);
  const progress=useMissionProgress();
  const completed=progress?.completed??{};
  const [shopping]=useStoredState<string[]>('dirt-town:shopping',[]);
  const [status,setStatus]=useState('');
  const region=regions.find(x=>x.slug===plan.region)!;
  const machine=machines.find(x=>x.slug===plan.machine);
  const ore=materials.find(x=>x.slug===plan.ore);
  const planned=attachments.filter(item=>shopping.includes(item.slug)&&item.available!==false&&item.price!==null&&!plan.gear.includes(item.slug));
  const target=machine?.price!==null&&machine?.price!==undefined&&!plan.owned.includes(machine.slug)?machine.price:0;
  const total=target+planned.reduce((sum,item)=>sum+(item.price??0),0);
  const gap=Math.max(0,total-plan.cash);
  const valley=region.slug==='valley';
  const pending=missions.filter(x=>x.region===region.title&&!completed[x.slug]);
  const recommendations:Record<string,[string,string]>={'Mining':[valley?'Scout the ore route and estimate deliveries.':'Review Valley first to plan ore deliveries.','/guides/complete-beginners-guide#step-5'],'Road Building':['Lay out the road and calculate the grade.','/tools/grade-calculator'],'Equipment Collection':['Find compatible shop and site attachments.','/tools/attachment-finder'],'Mission Completion':['Work through the next incomplete site mission.',pending[0]?'/missions#'+pending[0].slug:'/missions']};
  const [next,link]=recommendations[plan.goal];
  const toggle=(items:string[],slug:string)=>items.includes(slug)?items.filter(x=>x!==slug):[...items,slug];
  return <section className={styles.panel}><p>This is a manual checklist using Early Access launch data. See <a href="/interactive-map#badlands">Badlands starting equipment</a> from the December 7 patch.</p><div className={styles.split}><div><h2>Your operation</h2><div className={styles.fields}>
    <label>Current site<select value={plan.region} onChange={e=>setPlan({...plan,region:e.target.value})}>{regions.map(x=><option value={x.slug} key={x.slug}>{x.title}</option>)}</select></label>
    <label>Available funds<input type="number" min="0" value={plan.cash} onChange={e=>setPlan({...plan,cash:Math.max(0,Number(e.target.value)||0)})}/></label>
    <label>Goal<select value={plan.goal} onChange={e=>setPlan({...plan,goal:e.target.value})}>{goals.map(goal=><option key={goal}>{goal}</option>)}</select></label>
    <label>Purchase target<select value={plan.machine} onChange={e=>setPlan({...plan,machine:e.target.value})}>{machines.filter(x=>x.price!==null).map(x=><option value={x.slug} key={x.slug}>{x.title}</option>)}</select></label>
    {valley&&<label>Valley load-out material<select value={plan.ore} onChange={e=>setPlan({...plan,ore:e.target.value})}>{materials.filter(x=>x.price!==null&&x.price>0).map(x=><option value={x.slug} key={x.slug}>{x.title}</option>)}</select></label>}
  </div><details><summary>Owned equipment</summary><div className={styles.checks}>{machines.filter(x=>x.available!==false).map(x=><label key={x.slug}><input type="checkbox" checked={plan.owned.includes(x.slug)} onChange={()=>setPlan({...plan,owned:toggle(plan.owned,x.slug)})}/> {x.title}</label>)}{attachments.filter(x=>x.available!==false).map(x=><label key={x.slug}><input type="checkbox" checked={plan.gear.includes(x.slug)} onChange={()=>setPlan({...plan,gear:toggle(plan.gear,x.slug)})}/> {x.title}</label>)}</div></details>
  </div><div><h2>Recommended next step</h2><p><a href={link}>{next} →</a></p><dl className={styles.stats}><div><dt>Planned spend</dt><dd>{number(total)}</dd></div><div><dt>Funding gap</dt><dd>{number(gap)}</dd></div>{valley&&ore?.price&&<div><dt>Gross Valley funding estimate</dt><dd>{number(Math.ceil(gap/ore.price),'t '+ore.title)}</dd></div>}</dl><h2>Site equipment</h2><ul>{region.points.filter(([,category,,,path])=>['Machines','Attachments'].includes(category)&&![...plan.owned,...plan.gear].some(slug=>path.endsWith('/'+slug))).map(([name,,, ,path])=><li key={name}><a href={path}>{name}</a></li>)}</ul><a href={'/interactive-map#'+region.slug}>Open map and visit checklist →</a></div></div>
  <h2>Mission checklist</h2><div className={styles.checks}>{missions.filter(x=>x.region===region.title).map(x=><label key={x.slug}><input type="checkbox" checked={!!completed[x.slug]} onChange={event=>progress?.mark(x.slug,event.target.checked)}/> <a href={'/missions#'+x.slug}>{x.title}</a></label>)}</div>
  <div className={styles.actions}><button onClick={()=>{void navigator.clipboard.writeText(shareUrl(plan)).then(()=>setStatus('Plan link copied.')).catch(()=>setStatus('Clipboard unavailable.'));}}>Copy plan link</button><span role="status">{status||'Changes are saved in this browser.'}</span></div>
  </section>;
}
