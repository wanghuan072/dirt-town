import { ArrowRight, BookOpen, ChevronRight, ExternalLink } from 'lucide-react';
import Image from 'next/image';
import { byPath, childrenOf, tools } from '@/lib/data/content';
import { machines, attachments, materials, fitsMachine } from '@/lib/data/game';
import { supportEmail } from '@/config/site';
import type { Article } from '@/types/content';
import Scene from '@/components/content/Scene';
import GameplayMedia from '@/components/content/GameplayMedia';
import EquipmentGallery from '@/components/content/EquipmentGallery';
import WikiTopicPreview from '@/components/content/WikiTopicPreview';
import JsonLd from '@/seo/JsonLd';
import { pageSchema } from '@/seo/page-schema';
import { pageHeading } from '@/seo/page-heading';
import Catalog from './Catalog';
import { GuideDetail, ReferenceDetail } from './DetailPage';
import type { ComponentProps } from 'react';
import { MaterialAliases } from './GameConfigDetails';
import ToolPanel from '@/page/tools/ToolPanel';
import ToolDirectory from '@/page/tools/ToolDirectory';
import styles from '@/style/page/content/content.module.css';

import { AchievementCollection, MissionCollection, UpdateTimeline } from './Collections';
import { guideStills } from '@/lib/data/editorial-media';
import { equipmentImage } from '@/lib/data/equipment-images';
import { toolReading, wikiIntro, wikiItems, wikiReading } from '@/lib/data/directory-copy';
import { guideReading } from '@/lib/data/guide-copy';
import { toolCopy } from '@/lib/data/tool-copy';

function GuideImage({ still }: { still: readonly [string, string] }) {
  const [file, alt] = still;
  return <figure className={styles.guidePhoto}><div className={styles.storyPhoto}>
    <Image unoptimized src={'/images/gameplay/'+file+'.webp'} alt={'Dirt Town: '+alt} fill sizes="(max-width:768px) 100vw, 65vw"/>
  </div></figure>;
}

export function EntryCard({entry}:{entry:Article}) {
  const still=entry.path.startsWith('/guides/') ? guideStills[entry.path.split('/').at(-1)!]?.[1] : undefined;
  const topic=entry.path.split('/').at(-1)!;
  const guideInfo:Record<string,[string,string]>={
    'winter-update':['Playtest preview','Winter Update'],
    'mods-and-workshop':['Steam Workshop','Mods & Workshop'],
    'flower-hill-demo':['Steam Demo','Flower Hill walkthrough'],
    'complete-beginners-guide':['Early Access','Beginner’s guide']
  };
  if(still&&guideInfo[topic]){
    const [label,title]=guideInfo[topic];
    return <a className={styles.card} data-topic={topic} href={entry.path}>
      <GuideImage still={still}/>
      <div><small>{label}</small><h2>{title}</h2><p>{entry.description}</p>
        <span className={styles.read}>Read guide <ArrowRight size={17} aria-hidden="true"/></span>
      </div>
    </a>;
  }
  const wikiTopic=entry.path.startsWith('/wiki/');
  const Heading=wikiTopic?'h3':'h2';
  return <a className={styles.card} href={entry.path}>
    {still&&<GuideImage still={still}/>}
    {wikiTopic&&<div className={styles.wikiCardPreview}><WikiTopicPreview path={entry.path}/></div>}
    <div><Heading><span aria-hidden="true">{entry.icon} </span>{entry.title}</Heading><p>{entry.description}</p><span className={styles.read}>Explore <ArrowRight size={16} aria-hidden="true"/></span></div>
  </a>;
}
const wikiTopics = ['/wiki/materials', '/wiki/attachments', '/wiki/achievements'];

function WikiDirectory() {
  return <div className={styles.prose} data-wiki-directory>
    <section><h2>Find the right entry for your job</h2><p>{wikiIntro}</p></section>
    {wikiTopics.map(path => {
      const group = byPath(path)!;
      const slug = path.split('/').at(-1)!;
      return <section key={path}>
        <h2>{group.title}</h2>
        <ul>{[group, ...childrenOf(path)].map(entry => <li key={entry.path}>
          <a href={entry.path}>{entry.title}</a> · {wikiItems[entry.path.split('/').at(-1)!]}
        </li>)}</ul>
        {wikiReading[slug].map(copy => <p key={copy}>{copy}</p>)}
      </section>;
    })}
  </div>;
}

export default function ContentPage({page}:{page:Article}) {
  const segments=page.path.slice(1).split('/');
  const [,slug]=segments;
  const legalPage=segments[0]==='legal';
  const workshopTool=segments[0]==='tools'&&['grade-calculator','attachment-finder','progression-planner','paint-customizer','excavator-trainer','wheel-loader-trainer'].includes(slug);
  const bannerArt=page.type==='WebApplication'&&slug!=='paint-customizer'&&!workshopTool?page.art:null;
  const articleSections=page.path==='/tools'?toolReading:page.path==='/guides'?guideReading:page.sections??[];
  const crumbs=segments.map((_,index)=>'/'+segments.slice(0,index+1).join('/')).filter(path=>path!=='/legal');
  const children=page.path==='/tools' ? tools : childrenOf(page.path);
  const machine=segments[0]==='machines' ? machines.find(item=>item.slug===slug) : undefined;
  const attachment=segments[1]==='attachments' ? attachments.find(item=>item.slug===segments[2]) : undefined;
  const material=segments[1]==='materials' ? materials.find(item=>item.slug===segments[2]) : undefined;
  const reference: ComponentProps<typeof ReferenceDetail>['reference'] | undefined = machine
    ? { family:'machines', entry:machine, matches:attachments.filter(item=>fitsMachine(item,machine.slug)) }
    : attachment ? { family:'attachments', entry:attachment, matches:machines.filter(item=>fitsMachine(attachment,item.slug)) }
    : material ? { family:'materials', entry:material } : undefined;
  const related=page.related??[];
  const isCatalog=['/machines','/wiki/attachments','/wiki/materials'].includes(page.path);
  const guide=segments[0]==='guides' && slug ? guideStills[slug] : undefined;
  const edition=page.path==='/wiki'?styles.wikiGrid:page.path==='/guides'?styles.guideGrid:styles.grid;
  return <div className={'container '+styles.page} data-page={page.path}>
    <JsonLd data={pageSchema(page,['/',...crumbs].map(path=>({path,title:byPath(path)?.title??'Home'})),page.path==='/wiki'?wikiTopics.flatMap(path=>[byPath(path)!,...childrenOf(path)]):children,
      guide?'/images/gameplay/'+guide[1][0]+'.webp':equipmentImage(page.path))}/>
    <nav className={styles.crumbs} aria-label="Breadcrumb"><a href="/">Home</a>{crumbs.map(path=><span key={path}><ChevronRight size={14} aria-hidden="true"/>{path===page.path?<span aria-current="page">{page.title}</span>:<a href={path}>{byPath(path)?.title}</a>}</span>)}</nav>
    {reference ? <ReferenceDetail page={page} reference={reference}/> : guide
    ? <GuideDetail page={page} stills={guide}/> : <>
    <section className={styles.banner} data-workshop={workshopTool||undefined} data-catalog={isCatalog || legalPage || page.type==='WebApplication' || page.path==='/tools'}><div>
      {crumbs.length>1&&<a className={styles.sectionLink} href={crumbs.at(-2)}>{byPath(crumbs.at(-2)!)?.title}</a>}
      <h1>{pageHeading(page)}</h1><p>{page.description}</p>
      {(page.group||page.date)&&!workshopTool&&<small>{[page.group,page.date].filter(Boolean).join(' · ')}</small>}
    </div>{bannerArt&&<Scene art={bannerArt}/>}</section>
    <EquipmentGallery path={page.path}/>
    {page.path==='/missions'&&<MissionCollection/>}
    {page.path==='/updates'&&<UpdateTimeline/>}
    {page.path==='/wiki/achievements'&&<AchievementCollection/>}
    {page.type==='WebApplication'&&<>
      <ToolPanel slug={slug}/>
      <section className={styles.prose} data-tool-guide>
        <h2>How to use this tool</h2>
        {toolCopy[slug].map(([label, copy])=><p key={label}><strong>{label}.</strong> {copy}</p>)}
      </section>
    </>}
    {isCatalog ? <Catalog path={page.path} entries={children}/> : page.path==='/tools' ? <ToolDirectory entries={children}/> : children.length>0&&<section className={edition} aria-label={page.title+' directory'}>{children.map(entry=><EntryCard key={entry.path} entry={entry}/>)}</section>}
    {page.path==='/wiki/materials'&&<MaterialAliases/>}
    {page.path==='/wiki'&&<WikiDirectory/>}
    <GameplayMedia path={page.path}/>
    {articleSections.length>0&&<div className={styles.article} data-index={!legalPage&&articleSections.length>1}>
      {!legalPage&&articleSections.length>1&&<nav className={styles.contents} aria-label="On this page"><h2><BookOpen size={19} aria-hidden="true"/> On this page</h2><ol>{articleSections.map(([title],i)=><li key={title}><a href={'#step-'+(i+1)}>{title}</a></li>)}</ol></nav>}
      <div className={styles.prose}>{articleSections.map(([title,copy],i)=><section key={title} id={'step-'+(i+1)}><h2>{title}</h2>{copy.split('\n\n').map(paragraph=><p key={paragraph}>{paragraph}</p>)}</section>)}
        {legalPage&&<section><h2>Email</h2><p><a href={'mailto:'+supportEmail}>{supportEmail}</a></p></section>}</div>
    </div>}
    {page.path==='/media'&&<section className={styles.sheet}><h2>Game screenshots and footage</h2><div className={styles.links}><a href="https://store.steampowered.com/app/5275590/Dirt_Town/">Publisher screenshots on Steam ↗</a><a href="https://steamdb.info/app/5275590/screenshots/">Browse Steam screenshot records ↗</a><a href="https://steamcommunity.com/app/5275590/screenshots/">Player screenshots ↗</a><a href="https://www.youtube.com/watch?v=OI_NFacAqUk">Official launch trailer ↗</a><a href="https://www.youtube.com/channel/UCVe5SUP2w6Vhs9yaCev3VZQ">Developer gameplay clips ↗</a></div></section>}
    {page.path==='/updates'&&<section className={styles.sheet}><h2>Official Steam news</h2><div className={styles.links}><a href="https://store.steampowered.com/news/app/5275590">Early Access · App 5275590 ↗</a><a href="https://store.steampowered.com/news/app/5471710">Free Demo · App 5471710 ↗</a></div></section>}

    {related.length>0&&<section className={styles.sheet}><h2>Where to go next</h2><div className={styles.links}>{[...new Set(related)].map(path=>{
      const [route,section]=path.split('#');
      const title=section==='valley'?'Valley map':section==='flower-hill'?'Flower Hill map':section==='badlands'?'Badlands starting equipment':byPath(route)?.title;
      return <a key={path} href={path}>{title} →</a>;
    })}</div></section>}
    {page.source&&<section className={styles.source}><h2>On Steam</h2><a href={page.source}>{page.path.endsWith('/achievements')?'Dirt Town achievements':'Dirt Town on Steam'} <ExternalLink size={14} aria-hidden="true"/></a></section>}
    </>}
  </div>;
}
