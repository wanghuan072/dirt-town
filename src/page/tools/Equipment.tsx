'use client';
import {attachments,fitsMachine,machines,number} from '@/lib/data/game';
import {useStoredState} from '@/lib/browser/use-stored-state';
import { launchSnapshot } from '@/config/site';
import ReferencePreview from '@/components/content/ReferencePreview';
import styles from '@/style/page/tools/tools.module.css';

export default function Equipment() {
  const [selected,setSelected]=useStoredState<string[]>('dirt-town:compare',['excavator','crawler-dozer']);
  const chosen=machines.filter(item=>selected.includes(item.slug));
  const toggle=(slug:string)=>setSelected(values=>values.includes(slug)?values.filter(value=>value!==slug):values.length<3?[...values,slug]:values);
  return <section className={styles.panel}>
    <h2>Choose up to three machines</h2><p>{launchSnapshot} for specifications and fits. The Track Feeder shop listing reflects build 27290801. Configured fits include equipment only listed in the game files.</p><div className={styles.fields}>{machines.map(x=><label key={x.slug}><span><input type="checkbox" checked={selected.includes(x.slug)} disabled={selected.length>=3&&!selected.includes(x.slug)} onChange={()=>toggle(x.slug)}/> {x.title}{x.available===false?' (game files)':''}</span></label>)}</div>
    {chosen.length>0?<div className={styles.table+' '+styles.compareTable}><table><thead><tr><th scope="col">Specification</th>{chosen.map(x=><th scope="col" key={x.slug}><a href={'/machines/'+x.slug}>{x.title}</a></th>)}</tr></thead><tbody>
      <tr><th scope="row">Preview</th>{chosen.map(x=><td className={styles.comparePreview} key={x.slug}><ReferencePreview path={'/machines/'+x.slug}/></td>)}</tr>
      {[['Role',chosen.map(x=>x.type)],['Availability',chosen.map(x=>x.available===false?'Game files only':'Available at launch')],['Engine power',chosen.map(x=>number(x.power,'kW'))],['Chassis mass',chosen.map(x=>number(x.mass,'t'))],['Starting sites',chosen.map(x=>x.sites.join(', ')||'No confirmed placement')],['December 20 travel',chosen.map(x=>['large-wheel-loader','articulated-hauler'].includes(x.slug)?'30–50% faster uphill. Level speed unchanged.':'—')],['Configured top speed',chosen.map(x=>number(x.speed??null,'km/h'))],['Shop price',chosen.map(x=>x.price===null?'No shop listing':number(x.price))],['Acquisition',chosen.map(x=>x.acquisition??'Unverified')],['Playable / configured fits',chosen.map(x=>{const fits=attachments.filter(a=>fitsMachine(a,x.slug));return (x.available===false?0:fits.filter(a=>a.available!==false).length)+' / '+fits.length;})]].map(([label,values])=><tr key={String(label)}><th scope="row">{label}</th>{(values as string[]).map((value,i)=><td key={chosen[i].slug}>{value}</td>)}</tr>)}
    </tbody></table></div>:<p>Select a machine to see its specifications.</p>}
    <a href="/machines">Find machines and their locations →</a>
  </section>;
}
