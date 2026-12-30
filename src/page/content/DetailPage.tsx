import type { CSSProperties } from 'react';
import Image from 'next/image';
import { Snowflake, Boxes, Monitor, Save, Truck, Map as MapIcon, ArrowDown, ArrowRight, BookOpen, CalendarDays, ChevronRight, ExternalLink, List, MapPin } from 'lucide-react';
import type { Article, Attachment, DetailRow, Machine, Material } from '@/types/content';
import { byPath } from '@/lib/data/content';
import { missions, number, updates } from '@/lib/data/game';
import GameplayMedia from '@/components/content/GameplayMedia';
import ReferencePreview from '@/components/content/ReferencePreview';
import { AttachmentDetails, MachineAttachments, MachineDetails, MaterialDetails } from './ReferenceDetails';
import { MachineWorkingRange, TechnicalConfig } from './GameConfigDetails';
import { lastModifiedFor } from '@/seo/page-revisions';
import { pageHeading } from '@/seo/page-heading';
import { attachmentFieldCopy, materialFieldCopy } from '@/lib/data/field-copy';
import { guideExtra } from '@/lib/data/guide-copy';
import styles from '@/style/page/content/detail.module.css';

type Reference =
  | { family: 'machines'; entry: Machine; matches: Attachment[] }
  | { family: 'attachments'; entry: Attachment; matches: Machine[] }
  | { family: 'materials'; entry: Material };

type Still = readonly [file: string, description: string];

function Facts({ rows }: { rows: readonly DetailRow[] }) {
  return <dl className={styles.facts}>{rows.map(([title, value])=><div key={title}>
    <dt>{title}</dt><dd>{value}</dd>
  </div>)}</dl>;
}

function DetailIndex({ items }: { items: readonly DetailRow[] }) {
  return <nav className={styles.index} aria-label="On this page">
    <h2><List size={18} aria-hidden="true"/> On this page</h2>
    <ul>{items.map(([id, label])=><li key={id}>
      <a href={'#'+id}>{label}<ChevronRight size={15} aria-hidden="true"/></a>
    </li>)}</ul>
  </nav>;
}

const mapLabels: Record<string,string> = {valley:'Valley map','flower-hill':'Flower Hill map',badlands:'Badlands starting equipment'};

function RelatedLinks({ paths }: { paths: string[] }) {
  const links = [...new Set(paths)].flatMap(path=>{
    const [route, section] = path.split('#');
    const page = byPath(route);
    if (!page) return [];
    const sectionTitle = route==='/interactive-map' ? mapLabels[section]
      : route==='/missions' ? missions.find(mission=>mission.slug===section)?.title
      : route==='/updates' ? updates.find(update=>update.slug===section)?.title
      : undefined;
    const title = sectionTitle ?? page.title;
    return [{path, title, description: section ? undefined : page.description}];
  });
  if (!links.length) return null;
  return <section className={styles.related}>
    <h2>Where to go next</h2>
    <ul>{links.map(({path,title,description})=><li key={path}><a href={path}>
      <div><strong>{title}</strong>{description&&<p>{description}</p>}</div><ArrowRight size={18} aria-hidden="true"/>
    </a></li>)}</ul>
  </section>;
}

const mapPath = (name: string) => '/interactive-map#'+name.toLowerCase().replaceAll(' ','-');

export function ReferenceDetail({ page, reference }: { page: Article; reference: Reference }) {
  const { entry, family } = reference;
  const fieldCopy = reference.family === 'materials' ? materialFieldCopy(reference.entry)
    : reference.family === 'attachments' ? attachmentFieldCopy(reference.entry, reference.matches) : undefined;
  const availability = 'available' in entry && entry.available===false
    ? (family==='machines'?'Outside Early Access':'Game configuration')
    : 'Early Access';
  const locations = reference.family==='machines' ? reference.entry.sites
    : reference.family==='attachments' && reference.entry.site ? [reference.entry.site] : [];
  const quick: DetailRow[] = [];
  const specifications: DetailRow[] = [];
  const index: DetailRow[] = [
    ['field-guide',family==='machines'?'How to get and use it':family==='attachments'?'Fit and acquisition':'Haul planning'],
    ['specifications',family==='materials'?'Material properties':'Specifications'],
  ];
  let related: string[] = [];
  if (reference.family==='machines') {
    const { entry: machine, matches } = reference;
    quick.push(['Drive power',number(machine.power,'kW')],['Chassis mass',number(machine.mass,'t')]);
    if (machine.speed!=null) quick.push(['Top speed',number(machine.speed,'km/h')]);
    quick.push(['Shop price',machine.price===null?'No shop listing':number(machine.price)]);
    specifications.push(['Role',machine.type],['Availability',availability],...quick,...(machine.specs??[]));
    index.push(['attachments','Compatible attachments']);
    related = ['/tools/machine-comparison','/tools/attachment-finder',...locations.map(mapPath)];
    if (matches.length) quick.push(['Compatible attachments',String(matches.length)]);
    if (locations.length) quick.push(['Sites',locations.join(', ')]);
  } else if (reference.family==='attachments') {
    const { entry: attachment, matches } = reference;
    quick.push(['Shop price',attachment.price===null?'No shop listing':number(attachment.price)],
      ['Site placement',attachment.site??'Unverified']);
    if (matches.length) quick.push(['Compatible machines',String(matches.length)]);
    const fit = matches.map(item=>item.title).join(', ')||'Standalone item';
    specifications.push(['Type',attachment.type],['Availability',availability],['Shop price',quick[0][1]],
      ['Site placement',quick[1][1]],['Compatible equipment',fit],...(attachment.specs??[]));
    if (attachment.available!==false) related.push('/tools/attachment-finder');
  } else {
    const { entry: material } = reference;
    quick.push(['Bulk density',number(material.density,'kg/m³')],['Value per tonne',number(material.price)]);
    specifications.push(['Type',material.type],...quick,...(material.specs??[]));
    related = ['/tools/profit-calculator','/interactive-map#valley'];
  }
  if (fieldCopy) index.push(['working-notes', 'Working with '+entry.title]);
  index.push(['game-config','Detailed game settings']);

  return <>
    <article className={styles.reference} data-family={family}>
      <header className={styles.referenceHero}>
        <div className={styles.imageStage}>
          <ReferencePreview path={page.path} large/>
        </div>
        <div className={styles.summary}>
          <div className={styles.meta}><span>{entry.type}</span>{family!=='materials'&&<span>{availability}</span>}</div>
          <h1>{pageHeading(page)}</h1>
          <p>{page.description}</p>
          <Facts rows={quick}/>
          <div className={styles.heroActions}>
            <a className={styles.primary} href="#field-guide">{index[0][1]}<ArrowDown size={16} aria-hidden="true"/></a>
            {locations.length===1&&<a className={styles.secondary} href={mapPath(locations[0])}><MapPin size={16} aria-hidden="true"/>{locations[0]}</a>}
          </div>
        </div>
      </header>
      <div className={styles.detailLayout}>
        <DetailIndex items={index}/>
        <div className={styles.referenceBody}>
          {reference.family==='machines'&&<MachineDetails machine={reference.entry}/>}
          {reference.family==='attachments'&&<AttachmentDetails attachment={reference.entry} machines={reference.matches}/>}
          {reference.family==='materials'&&<MaterialDetails material={reference.entry}/>}
          <section id="specifications">
            <h2>{index[1][1]}</h2>
            <Facts rows={specifications}/>
            {reference.family==='materials'&&<>
              <h3>Terrain colors</h3>
              <dl className={styles.swatches}>{reference.entry.colors.map((color,i)=><div key={i} style={{'--sample-color':color} as CSSProperties}>
                <dt>{['Base','Shade','Light'][i]}</dt><dd>{color}</dd>
              </div>)}</dl>
            </>}
            {entry.slug==='ironstone'&&<p className={styles.detailNote}>
              Valley’s Ore mission tracks the two ironstone deposits separately. <a href="/wiki/materials/northeast-ironstone">Northeast ironstone</a> · <a href="/missions#ore">Ore targets</a>
            </p>}
          </section>
          {reference.family==='machines'&&<MachineWorkingRange slug={entry.slug}/>}
          {reference.family==='machines'&&<MachineAttachments machine={reference.entry} attachments={reference.matches}/>}
          {fieldCopy&&<section id="working-notes" data-field-copy>
            <h2>Working with {entry.title}</h2>
            {fieldCopy.map(([label, copy])=><p key={label}><strong>{label}.</strong> {copy}</p>)}
          </section>}
          <TechnicalConfig family={family} slug={entry.slug}/>
        </div>
      </div>
    </article>
    <RelatedLinks paths={[...(page.related??[]),...related]}/>
  </>;
}

function GuideFacts({winter}:{winter:boolean}) {
  const facts=winter ? [
    {Icon:Monitor,label:'Early Access',value:'Build 27535554',note:'Public game · Dec 20'},
    {Icon:Snowflake,label:'Winter Playtest',value:'Build 27726672',note:'Separate test · Dec 28'},
    {Icon:CalendarDays,label:'Public winter release',value:'Unconfirmed',note:'No date announced'}
  ] : [
    {Icon:Truck,label:'Vehicle mod',value:'Add equipment',note:'Achievements available'},
    {Icon:MapIcon,label:'Map',value:'Choose a site',note:'Start on new terrain'},
    {Icon:Save,label:'Savefile',value:'Play a copy',note:'Achievements off'}
  ];
  return <dl className={styles.guideFacts}>{facts.map(({Icon,label,value,note})=>
    <div key={label}><dt><Icon size={19} aria-hidden="true"/>{label}</dt><dd>{value}<small>{note}</small></dd></div>)}</dl>;
}

export function GuideDetail({ page, stills }: { page: Article; stills: Record<number, Still> }) {
  const sections = [...(page.sections??[]),...(guideExtra[page.path.split('/').at(-1)!]??[])];
  const [headline, ...subtitleParts] = pageHeading(page).split(': ');
  const subtitle = subtitleParts.join(': ');
  const winter=page.path.endsWith('/winter-update');
  const mods=page.path.endsWith('/mods-and-workshop');
  const Badge=winter?Snowflake:mods?Boxes:BookOpen;
  const demo = page.path.endsWith('/flower-hill-demo');
  const cover: Still = demo || !page.path.endsWith('/complete-beginners-guide') ? stills[1] : ['valley-gap','Forested gorge during the Valley opening tour'];
  const revised=lastModifiedFor(page.path)??page.date;
  return <>
    <article className={styles.guide} data-topic={winter?"winter":mods?"mods":"basics"}>
      <header className={styles.guideHero}>
        <div className={styles.guideLead}>
          <div className={styles.meta}><span><Badge size={16} aria-hidden="true"/>{demo?'Steam Demo':winter?'Playtest preview':mods?'Steam Workshop':'Steam Early Access'}</span></div>
          <h1>{headline}{subtitle&&<><span className={styles.titleSeparator}>: </span><span className={styles.guideSubtitle}>{subtitle}</span></>}</h1>
          <p>{page.description}</p>
          <div className={styles.byline}><a href="/legal/about-us">Dirt-town.org</a>
          {revised&&<time data-editorial-date dateTime={revised}><CalendarDays size={15} aria-hidden="true"/>Updated {new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(revised))}</time>}</div>
        </div>
        {cover&&<div className={styles.guideCover}>
          <Image unoptimized src={'/images/gameplay/'+cover[0]+'.webp'} alt={cover[1]} fill sizes="(max-width:768px) 100vw, 50vw" loading="eager"/>
        </div>}
      </header>
      {(winter||mods)&&<GuideFacts winter={winter}/>}
      <div className={styles.detailLayout}>
        <aside className={styles.guideSidebar}>
          <DetailIndex items={sections.map(([title],i)=>['step-'+(i+1),title])}/>
          {page.source&&<a className={styles.steam} href={page.source}>
            {demo?'Download the Demo on Steam':winter?'Playtest builds on SteamDB':mods?'Open Steam Workshop':'Early Access on Steam'}<ExternalLink size={16} aria-hidden="true"/>
          </a>}
        </aside>
        <div className={styles.guideBody}>
          {sections.map(([title,copy],i)=>{
            const still=stills[i];
            return <section key={title} id={'step-'+(i+1)}>
              <h2><span aria-hidden="true">{String(i+1).padStart(2,'0')}</span>{title}</h2>
              {copy.split('\n\n').map(p=><p key={p}>{p}</p>)}
              {still&&still!==cover&&<figure><div className={styles.chapterPhoto}>
                <Image unoptimized src={'/images/gameplay/'+still[0]+'.webp'} alt={still[1]} fill sizes="(max-width:768px) 100vw, 65vw"/>
              </div><figcaption>{still[1]}</figcaption></figure>}
            </section>;
          })}
          <GameplayMedia path={page.path}/>
        </div>
      </div>
    </article>
    <RelatedLinks paths={page.related??[]}/>
  </>;
}
