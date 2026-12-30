'use client';

import {useState} from 'react';
import Image from 'next/image';
import {ArrowUpRight, MapPin, Plus, Search, ShoppingBasket, SlidersHorizontal, Trash2} from 'lucide-react';
import {useStoredState} from '@/lib/browser/use-stored-state';
import {launchSnapshot} from '@/config/site';
import type {AttachmentOption} from './attachment-options';
import styles from '@/style/page/tools/workshop.module.css';

const emptyFilters={query:'',machine:'',category:'',acquisition:'',site:'',budget:''};
const amount=(value:number)=>value.toLocaleString('en-US',{maximumFractionDigits:1});

export default function AttachmentFinder({items}:{items:AttachmentOption[]}) {
  const [filters,setFilters]=useState(emptyFilters);
  const [shopping,setShopping]=useStoredState<string[]>('dirt-town:shopping',[]);
  const choices=[...new Map(items.flatMap(item=>item.fits).map(machine=>[machine.slug,machine.title]))].sort((a,b)=>a[1].localeCompare(b[1]));
  const sites=[...new Map(items.flatMap(item=>item.sites).map(site=>[site.slug,site.title]))];
  const categories=[...new Set(items.map(item=>item.type))].sort();
  const budget=filters.budget===''?null:Number(filters.budget);
  const validBudget=budget===null||(Number.isFinite(budget)&&budget>=0);
  const query=filters.query.trim().toLowerCase();
  const matches=validBudget?items.filter(item=>
    (!filters.machine||item.fits.some(machine=>machine.slug===filters.machine))&&
    (!filters.category||item.type===filters.category)&&
    (!query||[item.title,item.description,item.type].some(value=>value.toLowerCase().includes(query)))&&
    (budget===null||(item.price!==null&&item.price<=budget))&&
    (!filters.site||item.sites.some(site=>site.slug===filters.site))&&
    (filters.acquisition!=='shop'||item.price!==null)&&
    (filters.acquisition!=='site'||item.sites.length>0)&&
    (filters.acquisition!=='included'||item.included),
  ):[];
  const planned=items.filter(item=>item.price!==null&&shopping.includes(item.slug));
  const purchaseTotal=planned.reduce((sum,item)=>sum+(item.price??0),0);
  const toggle=(slug:string)=>setShopping(ids=>ids.includes(slug)?ids.filter(id=>id!==slug):[...ids,slug]);
  const update=(key:keyof typeof emptyFilters,value:string)=>setFilters(current=>({...current,[key]:value}));
  return <div className={styles.finderGrid}>
    <aside className={styles.finderSide}>
      <section className={styles.card} aria-labelledby="filters-heading">
        <div className={styles.cardHead}><h2 id="filters-heading"><SlidersHorizontal size={19} aria-hidden="true"/> Filters</h2>
          <button className={styles.textButton} type="button" onClick={()=>setFilters(emptyFilters)}>Reset filters</button></div>
        <div className={styles.filterFields}>
          <label>Find an attachment<span className={styles.searchInput}><Search size={17} aria-hidden="true"/>
            <input type="search" value={filters.query} placeholder="e.g. grading bucket" onChange={event=>update('query',event.target.value)}/></span></label>
          <label>Machine<select value={filters.machine} onChange={event=>update('machine',event.target.value)}>
            <option value="">Any machine</option>{choices.map(([slug,title])=><option key={slug} value={slug}>{title}</option>)}
          </select></label>
          <label>Attachment type<select value={filters.category} onChange={event=>update('category',event.target.value)}>
            <option value="">Any type</option>{categories.map(type=><option key={type}>{type}</option>)}
          </select></label>
          <label>Acquisition<select value={filters.acquisition} onChange={event=>update('acquisition',event.target.value)}>
            <option value="">Any acquisition</option><option value="shop">Shop listing</option><option value="site">Placed on site</option><option value="included">Standard equipment</option>
          </select></label>
          <label>Map placement<select value={filters.site} onChange={event=>update('site',event.target.value)}>
            <option value="">Any site</option>{sites.map(([slug,title])=><option value={slug} key={slug}>{title}</option>)}
          </select></label>
          <label>Maximum shop price<input type="number" min="0" step="any" value={filters.budget} aria-invalid={!validBudget}
            placeholder="No limit" onChange={event=>update('budget',event.target.value)}/></label>
        </div>
      </section>
      <section className={styles.card} aria-labelledby="purchase-heading">
        <h2 id="purchase-heading"><ShoppingBasket size={20} aria-hidden="true"/> Purchase list</h2>
        {planned.length?<ul className={styles.purchaseList}>{planned.map(item=><li key={item.slug}>
          <span>{item.title}<small>{amount(item.price!)}</small></span><button className={styles.iconButton} type="button"
            onClick={()=>toggle(item.slug)} aria-label={'Remove '+item.title}><Trash2 size={16} aria-hidden="true"/></button>
        </li>)}</ul>:<p className={styles.note}>Add shop items to estimate your budget.</p>}
        <div className={styles.total}><span>Shop total</span><strong aria-live="polite">{amount(purchaseTotal)}</strong></div>
        <a className={styles.inlineLink} href="/tools/progression-planner">Plan funding <ArrowUpRight size={15} aria-hidden="true"/></a>
      </section>
    </aside>
    <section aria-labelledby="results-heading" className={styles.results}>
      <div className={styles.resultHead}><div><h2 id="results-heading">Compatible attachments</h2><p>{launchSnapshot} · Stock equipment only. For mod mounts, check the <a href="/guides/mods-and-workshop">Workshop guide</a>.</p></div>
        <strong role="status">{validBudget?matches.length+' matching attachments':'Enter a valid shop price'}</strong></div>
      {matches.length?<div className={styles.resultGrid}>{matches.map(item=><article className={styles.attachment} key={item.slug}>
        <div className={styles.attachmentTop}>
          {item.image&&<div className={styles.attachmentPhoto}><Image src={item.image} alt={'Dirt Town '+item.title+' attachment preview'} width={192} height={144} unoptimized/></div>}
          <div><span className={styles.badge}>{item.type}</span><h3><a href={item.path}>{item.title}</a></h3>
            <p>{item.description}</p></div>
        </div>
        <dl className={styles.attachmentMetadata}>
          <div><dt>Fits</dt><dd>{item.fits.length?item.fits.map(machine=><a href={'/machines/'+machine.slug} key={machine.slug}>{machine.title}</a>):'Standalone infrastructure'}</dd></div>
          <div><dt>Acquisition</dt><dd>{item.price!==null?<strong>{amount(item.price)} in shop</strong>:item.included?'Standard equipment':'No confirmed shop listing'}</dd></div>
        </dl>
        {item.sites.map(site=><a className={styles.placement} href={'/interactive-map#'+site.slug} key={site.slug}>
          <MapPin size={16} aria-hidden="true"/><span>{site.title} placement · X {amount(site.x)}, Z {amount(site.z)}</span>
        </a>)}
        <footer className={styles.attachmentFooter}>
          <a className={styles.inlineLink} href={item.path}>View details <ArrowUpRight size={15} aria-hidden="true"/></a>
          {item.price!==null&&<button type="button" aria-pressed={shopping.includes(item.slug)} onClick={()=>toggle(item.slug)}
            aria-label={(shopping.includes(item.slug)?'Remove ':'Add ')+item.title+' '+(shopping.includes(item.slug)?'from':'to')+' purchase list'}>
            {!shopping.includes(item.slug)&&<Plus size={16} aria-hidden="true"/>}
            <span>{shopping.includes(item.slug)?'Added':'Add to list'}</span>
          </button>}
        </footer>
      </article>)}</div>:<p className={styles.empty}>No attachments match these filters. Try another machine, acquisition method or price.</p>}
      <a className={styles.inlineLink} href="/wiki/attachments">Browse the full attachment catalog <ArrowUpRight size={16} aria-hidden="true"/></a>
    </section>
  </div>;
}
