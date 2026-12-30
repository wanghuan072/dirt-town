'use client';
import {useState} from 'react';
import {calculateHaul,type HaulInput} from '@/lib/tools/calculations';
import {materials as launchMaterials} from '@/lib/data/game';
import styles from '@/style/page/tools/tools.module.css';

const materials=launchMaterials.filter(item=>item.slug!=='roadmix');
const haulDefault={price:600,density:3000,volume:8,fill:100,capacity:20,minutes:10,target:30000,cost:0};
const haulLabels={price:'Price per tonne',density:'Bulk density (kg/m³)',volume:'Bed capacity (m³)',fill:'Fill level (%)',capacity:'Maximum payload (t)',minutes:'Minutes per round trip',target:'Target funds',cost:'Costs per trip'};
const fmt=(value:number)=>value.toLocaleString('en-US',{maximumFractionDigits:2});
export default function Calculators() {
  const [haul,setHaul]=useState(haulDefault);
  const income=calculateHaul(haul);
  const stats=income?[['Payload',fmt(income.payload)+' t'],['Gross / trip',fmt(income.gross)],['Net / trip',fmt(income.net)],['Gross / hour',fmt(income.hourly)],['Net / hour',fmt(income.netHourly)],['Trips to net target',income.trips??'No positive net income']]:[];
  return <section className={styles.panel}>
    <div className={styles.split}><div><h2>Inputs</h2><p>Presets use December 4 material rates. Enter a measured round trip with loading and unloading. The December 20 uphill improvement for loaders and haulers does not apply to level travel. Replace the example route and vehicle values with your own measurements.</p>
      <label>Material preset<select defaultValue="" onChange={event=>{
        const material=materials.find(x=>x.slug===event.target.value);
        if(material&&material.price!==null)setHaul({...haul,density:material.density,price:material.price});
      }}><option value="">Choose material</option>{materials.filter(material=>material.price!==null).map(material=><option key={material.slug} value={material.slug}>{material.title}</option>)}</select></label>
      <div className={styles.fields}>{Object.entries(haul).map(([key,value])=><label key={key}>{haulLabels[key as keyof HaulInput]}<input type="number" step="any" value={Number.isNaN(value)?'':value} onChange={event=>setHaul({...haul,[key]:event.currentTarget.valueAsNumber})}/></label>)}</div>
    </div><div><h2>Estimated results</h2>{!stats.length&&<p role="status">Enter positive density, volume, payload limit and trip time. Price, cost and target must be zero or greater. Fill must be between 0% and 100%.</p>}<dl className={styles.stats}>{stats.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></div></div>
    {income&&<><h2>Valley load-out material comparison</h2><p>Payload is capped at the lower of the weight limit and the volume-based load. Presets use the launch configuration’s base sale rates before crew bonuses. Enter the rate you actually receive to estimate a route under your current conditions.</p><div className={styles.table}><table><thead><tr><th scope="col">Material</th><th scope="col">Gross / trip</th><th scope="col">Gross / hour</th></tr></thead><tbody>{materials.map(material=>{const comparison=material.price===null?null:calculateHaul({...haul,price:material.price,density:material.density});return comparison&&<tr key={material.slug}><td><a href={'/wiki/materials/'+material.slug}>{material.title}</a></td><td>{fmt(comparison.gross)}</td><td>{fmt(comparison.hourly)}</td></tr>;})}</tbody></table></div></>}
  </section>;
}
