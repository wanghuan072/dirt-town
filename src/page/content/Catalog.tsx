'use client';
import {useState} from 'react';
import {machines,attachments,materials,missions,number,fitsMachine} from '@/lib/data/game';
import type {Article} from '@/types/content';
import { useStoredState } from '@/lib/browser/use-stored-state';
import { panels } from '@/lib/data/paint';
import { launchSnapshot } from '@/config/site';
import Equipment from '@/page/tools/Equipment';
import ReferencePreview from '@/components/content/ReferencePreview';
import styles from '@/style/page/content/content.module.css';

export default function Catalog({path,entries}:{path:string;entries:Article[]}) {
  const materialCatalog=path==='/wiki/materials';
  const Card=materialCatalog?'article':'a';
  const [query,setQuery]=useState(''),[category,setCategory]=useState(''),[sort,setSort]=useState('featured'),[price,setPrice]=useState(''),[availability,setAvailability]=useState('');
  const [complete]=useStoredState<Record<string,boolean>>('dirt-town:missions',{});
  const data=path==='/machines'?machines:path==='/wiki/attachments'?attachments:path==='/wiki/materials'?materials:missions;
  const rows=data.flatMap(item=>{
    const entry=entries.find(record=>record.path.endsWith('/'+item.slug));
    if(!entry)return [];
    const type='type' in item?item.type:item.region;
    const available=!('available' in item)||item.available!==false;
    const power='power' in item?item.power:null;
    const locations='sites' in item?item.sites.join(', '):'site' in item?item.site??'':'region' in item?item.region:'';
    const fit='machine' in item?machines.filter(machine=>fitsMachine(item,machine.slug)).map(machine=>machine.title).join(', '):'';
    const priceLabel=item.price===null?'—':number(item.price);
    const compatible='mass' in item ? attachments.filter(attachment=>fitsMachine(attachment,item.slug)) : [];
    const stats='mass' in item ? [
      ['Power',power===null?'—':number(power,'kW')],['Chassis',item.mass===null?'—':number(item.mass,'t')],
      ['Shop price',priceLabel],[available?'Playable / total fits':'Configured fits',available?compatible.filter(attachment=>attachment.available!==false).length+' / '+compatible.length:String(compatible.length)],
    ] : 'density' in item ? [
      ['Bulk density',number(item.density,'kg/m³')],['Value / t',priceLabel],
    ] : 'region' in item ? [
      ['Objectives',String(item.objectives.length)],['Fixed reward',item.price===null?'None':priceLabel],
    ] : [
      ['Shop price',priceLabel],...(item.specs?.slice(0,1)??[]),
    ];
    return [{entry,item,type,available,locations,fit,stats,power}];
  });
  const search=query.trim().toLowerCase();
  const shown=rows.filter(row=>[row.entry.title,row.entry.description,row.type,row.locations,row.fit].join(' ').toLowerCase().includes(search)&&(!category||row.type===category)&&(!price||(price==='unknown'?row.item.price===null:row.item.price!==null&&row.item.price<=Number(price)))&&(!availability||(availability==='available')===row.available));
  const sortValue=(row:typeof rows[number])=>sort==='price'?(row.item.price??Infinity):row.power===null?Infinity:-row.power;
  if(sort!=='featured') shown.sort((a,b)=>(sort==='name'?0:sortValue(a)-sortValue(b))||a.entry.title.localeCompare(b.entry.title));
  return <section aria-label={materialCatalog?'Material directory':'Filterable directory'}>
    {path==='/machines'&&<details className={styles.contextTool} id="machine-comparison"><summary>Compare machines</summary><Equipment/></details>}
    <div className={styles.filters}>
    <label>Search<input type="search" placeholder="Search entries..." value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <label>{path==='/missions'?'Map':'Category'}<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{[...new Set(rows.map(x=>x.type))].map(type=><option key={type}>{type}</option>)}</select></label>
    {path!=='/missions'&&<label>Maximum price<select value={price} onChange={e=>setPrice(e.target.value)}><option value="">Any price</option><option value="5000">5,000</option><option value="50000">50,000</option><option value="150000">150,000</option><option value="unknown">Unverified price</option></select></label>}
    {(path==='/machines'||path==='/wiki/attachments')&&<label>Availability<select value={availability} onChange={e=>setAvailability(e.target.value)}><option value="">All entries</option><option value="available">Early Access</option><option value="unavailable">Outside Early Access</option></select></label>}
    <label>Sort by<select value={sort} onChange={e=>setSort(e.target.value)}><option value="featured">Catalog order</option><option value="name">Name</option><option value="price">Price, low to high</option>{path==='/machines'&&<option value="power">Power, high to low</option>}</select></label>
  </div>
  <p className={styles.count} role="status">{shown.length} {shown.length===1?'result':'results'} · {launchSnapshot}</p>
  {shown.length===0&&<p>Try a different search or clear the filters.</p>}
  <div className={styles.catalogGrid}>{shown.map(({entry,item,type,fit,available,locations,stats})=><Card key={entry.path} href={materialCatalog?undefined:entry.path} className={styles.catalogCard}>
    <ReferencePreview path={entry.path}/>
    <div className={styles.catalogBody}>
      <div className={styles.cardMeta}><span>{type}</span>{!available&&<span>Game files only</span>}{path==='/missions'&&complete[item.slug]&&<span>Completed</span>}{path==='/machines'&&panels[item.slug]&&<span>Paintable</span>}</div>
      {materialCatalog?<h3><a href={entry.path}>{entry.title}</a></h3>:<h2>{entry.title}</h2>}<p>{entry.description}</p>
      <dl className={styles.cardStats}>{stats.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <div className={styles.cardFoot}>{(locations||fit)&&<span>{locations||fit}</span>}<strong>Open details →</strong></div>
    </div>
  </Card>)}</div>
  </section>;
}
