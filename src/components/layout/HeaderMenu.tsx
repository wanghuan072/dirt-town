'use client';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import { Search, Menu, X } from 'lucide-react';
import { useRef, useState } from 'react';
import styles from '@/style/layout/shell.module.css';
export default function HeaderMenu({navigation,index}: {navigation:ReadonlyArray<readonly [string,string]>;index:{title:string;description:string;path:string}[]}) {
  const path = usePathname();
  const [open,setOpen] = useState(false);
  const [search,setSearch] = useState('');
  const [active,setActive] = useState(false);
  const menuButton=useRef<HTMLButtonElement>(null);
  const query = search.toLowerCase().trim();
  const matches = query ? index.filter(item=>query.split(/\s+/).every(word=>(item.title+' '+item.description).toLowerCase().includes(word))).sort((a,b)=>Number(b.title.toLowerCase().includes(query))-Number(a.title.toLowerCase().includes(query))).slice(0,9) : [];
  return <header className={styles.header} data-home={path==='/'} onKeyDown={event=>{
    if(event.key==='Escape'&&open){setOpen(false);menuButton.current?.focus();}
  }}>
    <div className={'container '+styles.bar}>
      <a className={styles.brand} href="/" aria-label="Dirt Town home">
        <span className={styles.brandMark}><Image src="/images/dirt-town-mark.png" width={38} height={38} alt=""/></span>
        <span className={styles.brandName}>Dirt <span>Town</span></span>
      </a>
      <button ref={menuButton} className={styles.menu} aria-expanded={open} aria-controls="primary-nav" aria-label={open?'Close menu':'Open menu'} onClick={()=>setOpen(!open)}>{open?<X aria-hidden="true"/>:<Menu aria-hidden="true"/>}</button>
      <nav id="primary-nav" className={styles.nav} data-open={open} aria-label="Main navigation">{navigation.map(([label,href])=><a key={href} href={href} aria-current={path===href?'page':undefined} data-active={href==='/'?path==='/':path===href||path.startsWith(href+'/')}>{label}</a>)}</nav>
      <form className={styles.search} role="search" onSubmit={event=>{event.preventDefault();if(matches[0]) location.assign(matches[0].path);}} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setActive(false);}} onKeyDown={event=>{if(event.key==='Escape')setActive(false);}}>
        <Search size={17} aria-hidden="true"/><input type="search" aria-label="Search Dirt Town" placeholder="Search Dirt Town..." value={search} onFocus={()=>setActive(true)} onChange={event=>{setSearch(event.target.value);setActive(true);}}/>
        {active&&query&&<div className={styles.results} aria-label="Search results">{matches.length ? matches.map(item=><a key={item.path} href={item.path}><strong>{item.title}</strong><small>{item.path.split('/')[1]}</small></a>) : <p role="status">No matches found.</p>}</div>}
      </form>
    </div>
  </header>;
}
