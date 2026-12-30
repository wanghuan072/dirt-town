import Image from 'next/image';
import { ArrowRight, MapPin, Megaphone, Mountain, Wrench } from 'lucide-react';
import { steam, demo, community } from '@/config/site';
import { byPath, entries, featuredTools } from '@/lib/data/content';
import { machines, number, updates } from '@/lib/data/game';
import { equipmentAlt, equipmentImage } from '@/lib/data/equipment-images';
import Scene from '@/components/content/Scene';
import ReferencePreview from '@/components/content/ReferencePreview';
import JsonLd from '@/seo/JsonLd';
import { heroArt, metadataFor } from '@/seo/metadata';
import { pageSchema } from '@/seo/page-schema';
import { pageHeading } from '@/seo/page-heading';
import styles from '@/style/page/home/home.module.css';
import sceneStyles from '@/style/content/scene.module.css';

const intro = {path:'/',title:'Dirt Town',description:'Find the Valley excavator, haul your first load on Flower Hill, compare machines and plan roads with maps, guides and tools for Dirt Town.'};
export const metadata = metadataFor(intro);
const picturedMachines = machines.filter(machine=>equipmentImage('/machines/'+machine.slug));
const quarryCaption = 'Dirt Town excavator and hauler at a forest quarry';
const shortcuts = [
  ['🚜','Machines','Find a vehicle','/machines'],['🪝','Attachments','Check what fits','/wiki/attachments'],['🪨','Materials','Check weight and value','/wiki/materials'],
  ['📋','Missions','Check the objectives','/missions'],['🗺️','Maps','Find a site marker','/interactive-map'],['⚙️','Tools','Plan a job','/tools']
];
const roadmap = [
  ['Get Started','Learn the equipment and haul your first load on Flower Hill.','/missions#sand-haul-and-more'],
  ['Rescue the Excavator','Find the machine and work out your approach to the swamp.','/missions#rescue-the-excavator'],
  ['Collect Site Attachments','Locate the breaker and rock claw on Valley.','/interactive-map#valley'],
  ['Expand Your Operations','Plan equipment purchases around your next project.','/tools/progression-planner'],
];
const faq = [
  ['Who makes Dirt Town?','Skyturns develops and publishes Dirt Town, a terrain-physics sandbox where you operate machinery to dig, haul, mine and build roads.'],
  ['Is Dirt Town free?','The Flower Hill Demo is free on Steam. The main Early Access game is sold separately. The December 8 update requires a fresh Demo save.','/guides/flower-hill-demo'],
  ['How do you get the excavator in Dirt Town?','On Valley, use the rescue mission to find the partly submerged excavator. Scout the shore, prepare a firm approach and use supported chain connections to pull it clear of the rescue zone.','/missions#rescue-the-excavator'],
  ['How much can you earn in an hour hauling in Dirt Town?','It depends on the material, payload and full trip time. Valley’s listed azurite rate is 600 per tonne. Enter your load and time from loading to returning empty to estimate hourly haul income.','/tools/profit-calculator'],
  ['Does Dirt Town support multiplayer?','The Steam store lists online co-op for up to four players.',steam],
  ['Can you customize machines in Dirt Town?','Use the Forward Station to repaint supported equipment. The paint tool lets you preview individual panels and estimate the bill.','/tools/paint-customizer'],
  ['Is Dirt Town on Xbox or PS5?','Dirt Town is listed on Steam for Windows and supported Macs. For current Xbox or PS5 availability, see the Steam store for platform information.',steam],
  ['Is Dirt Town on mobile or Android?','The Steam listing covers Windows and supported Macs. For the latest platform information, including any mobile or Android announcements, see the Steam store.',steam],
  ['How much does Dirt Town cost?','The Demo is free on Steam. The Early Access game is sold separately. See the Steam store for the current price in your region.',steam],
  ['Does Dirt Town support mods and Workshop?','Subscribe to vehicles and maps in Steam Workshop, then manage vehicle mods in the in-game Mods menu. Joining co-op downloads the host’s mods for that session. Vehicle mods allow achievements. Subscribed Workshop worlds open in a new save slot with achievements disabled.','/guides/mods-and-workshop'],
] as const;
export default function HomePage() {
  return <>
    <JsonLd data={pageSchema(intro,[],[],heroArt,faq)}/>
    <section className={styles.hero} data-home-hero>
      <Image className={styles.heroImage} src={heroArt} alt={quarryCaption} fill preload sizes="100vw"/>
      <div className="container"><div className={styles.heroCopy}>
        <p className={styles.kicker}><Mountain size={17} aria-hidden="true"/> THE UNOFFICIAL DIRT TOWN HUB</p>
        <h1>{pageHeading(intro)}</h1><p className={styles.subtitle}>Wiki, Guides, Maps &amp; Workshop</p>
        <p className={styles.description}>Find the excavator on Valley, check what fits your loader, or plot a haul before you move a machine. Playing the Demo? Start with the Flower Hill walkthrough.</p>
        <div className={styles.actions}><a className={styles.gold} href="/machines">🚜 Explore Machines <ArrowRight size={17}/></a><a className={styles.green} href="/interactive-map"><MapPin size={18}/> Interactive Map <ArrowRight size={17}/></a></div>
      </div>
      <div className={styles.heroLinks}>{[['🚜','Machine Specs','Locations, power and attachments','/machines'],['📍','Interactive Map','Find equipment or mark a haul route','/interactive-map'],['🛠️','Workshop Tools','Practise controls and plan jobs','/tools']].map(([icon,title,summary,path])=><a href={path} key={path}><span aria-hidden="true">{icon}</span><span><strong>{title}</strong><small>{summary}</small></span></a>)}</div>
      </div><small className={styles.heroCredit} aria-hidden="true">{quarryCaption}</small>
    </section>
    <div className={'container '+styles.body}>
      <section className={styles.quick} aria-label="Explore Dirt Town">{shortcuts.map(([icon,title,summary,path])=><a href={path} key={path}><span aria-hidden="true" className={styles.emoji}>{icon}</span><span><strong>{title}</strong><small>{summary}</small></span><ArrowRight size={15}/></a>)}</section>
      <section className={styles.workshop}>
        <div className={styles.heading}><Wrench aria-hidden="true" className={styles.wrench}/><div><h2>Dirt Town Workshop</h2><p>Practical tools to plan, customize and get more out of your game.</p></div><a className={styles.pill} href="/tools">View All Tools <ArrowRight size={14}/></a></div>
        <div className={styles.bento}>{featuredTools.map(tool=>{
          const cover=tool.path==='/tools/wheel-loader-trainer'?'/images/equipment/large_loader.jpg':'/images/equipment/excavator.jpg';
          const excavator=tool.path==='/tools/excavator-trainer';
          return <a className={styles.tool} href={tool.path} key={tool.path}>{tool.art ? <Scene art={tool.art}/>
            : <span className={styles.trainerCover}><Image src={cover} alt={equipmentAlt(cover)} fill sizes="(max-width:768px) 100vw, 45vw"/>{excavator&&<span className={sceneStyles.label} aria-hidden="true">Dirt Town tracked excavator on sandy ground</span>}</span>}<span className={styles.toolCaption}><span aria-hidden="true" className={styles.emoji}>{tool.icon}</span><span><strong>{tool.title}</strong><small>{tool.description}</small></span><span className={styles.arrow}><ArrowRight size={16}/></span></span></a>;
        })}</div>
      </section>
      <div className={styles.machineRow}>
        <section className={styles.panel}><div className={styles.heading}><span aria-hidden="true" className={styles.emoji}>🚜</span><div><h2>Explore Dirt Town Machines</h2><p>Browse equipment and find the right machine for your operation.</p></div><a className={styles.pill} href="/machines">View All Machines <ArrowRight size={14}/></a></div>
          <div className={styles.machineGrid}>{picturedMachines.slice(0,6).map(machine=><a href={'/machines/'+machine.slug} key={machine.slug}>
            <ReferencePreview path={'/machines/'+machine.slug}/>
            <span className={styles.machineText}>
              <strong>{machine.title}</strong><small>{machine.description}</small>
              <small className={styles.machineSpecs}>{[machine.power===null ? null : number(machine.power,'kW'),machine.mass===null ? null : number(machine.mass,'t')].filter(Boolean).join(' · ')}</small>
            </span>
          </a>)}</div>
        </section>
        <section className={styles.panel}><div className={styles.heading}><span aria-hidden="true" className={styles.emoji}>📣</span><div><h2>Latest Updates</h2></div><a className={styles.pill} href="/updates">View All <ArrowRight size={14}/></a></div>
          <div className={styles.updates}>{updates.map(update=><a href={'/updates#'+update.slug} key={update.slug}><Megaphone size={21} aria-hidden="true"/><span><strong>{update.title}</strong><small>{update.type}</small><small>{update.description}</small>{update.date&&<time dateTime={update.date}>{new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(update.date))}</time>}</span></a>)}<a className={styles.newsLink} href="https://store.steampowered.com/news/app/5275590">Official Steam announcements <ArrowRight size={15}/></a></div>
        </section>
      </div>
      <div className={styles.mapRow}>
        <section className={styles.mapCard}><div className={styles.mapCopy}><h2><MapPin aria-hidden="true"/> Dirt Town Interactive Map</h2><p>Plot routes on Valley and Flower Hill, or check the starting equipment confirmed for Badlands.</p><div className={styles.mapLinks}><a href="/interactive-map#valley">Valley</a><a href="/interactive-map#flower-hill">Flower Hill</a><a href="/interactive-map#badlands">Badlands</a></div></div></section>
        <section className={styles.panel}><div className={styles.heading}><span aria-hidden="true" className={styles.emoji}>🚩</span><div><h2>Mission Roadmap</h2><p>A suggested path for growing your operation.</p></div></div>
          <ol className={styles.roadmap}>{roadmap.map(([title,description,path],i)=><li key={title}><a href={path}><span className={styles.step}>{i+1}</span><span><strong>{title}</strong><small>{description}</small></span><ArrowRight size={16} aria-hidden="true"/></a></li>)}</ol>
        </section>
      </div>
      <div className={styles.bottomRow}>
        <section className={styles.panel}><div className={styles.heading}><span aria-hidden="true" className={styles.emoji}>🪨</span><div><h2>Materials &amp; Attachments</h2><p>Find resources and equipment for the next job.</p></div><a className={styles.pill} href="/wiki">View Wiki <ArrowRight size={14}/></a></div>
          <div className={styles.materials}>{['/wiki/materials/azurite','/wiki/materials/quartz','/wiki/attachments/breaker','/wiki/attachments/tiltrotator'].map((path,i)=>{const item=byPath(path)!;return <a key={path} href={path}><span aria-hidden="true">{['💎','🪨','🔨','⚙️'][i]}</span><strong>{item.title}</strong><small>{item.description}</small><ArrowRight size={14}/></a>;})}</div>
        </section>
        <section className={styles.panel}><div className={styles.heading}><span aria-hidden="true" className={styles.emoji}>🎓</span><div><h2>Beginner Guides</h2><p>Get started with practical walkthroughs and tips.</p></div><a className={styles.pill} href="/guides">View All Guides <ArrowRight size={14}/></a></div>
          <div className={styles.guideGrid}>{entries.filter(entry=>entry.path.startsWith('/guides/')).slice(0,4).map(guide=><a key={guide.path} href={guide.path}><span aria-hidden="true" className={styles.emoji}>{guide.icon}</span><span><strong>{guide.title}</strong><small>{guide.description}</small></span><ArrowRight size={15}/></a>)}</div>
        </section>
      </div>
      <section className={styles.about}><Scene art="cabin"/><div><h2>What Is Dirt Town?</h2><p>Dirt Town is Skyturns’ earthmoving sandbox for Windows and supported Macs. Use heavy machinery to dig, haul, mine and build roads on simulated terrain, alone or in online co-op. Find community content through Steam Workshop.</p><p><a href={steam}>Steam store ↗</a> · <a href={demo}>Free Steam Demo ↗</a> · <a href={community+'workshop/'}>Steam Workshop ↗</a> · <a href="/media">Gameplay media →</a></p></div></section>
      <section className={styles.panel}><div className={styles.heading}><span className={styles.emoji} aria-hidden="true">❔</span><h2>Frequently Asked Questions</h2></div><div className={styles.faq}>{faq.map(([q,a,href])=><details key={q}><summary>{q}</summary><p>{a} {href&&<a href={href}>Read more →</a>}</p></details>)}</div></section>
    </div>
  </>;
}
