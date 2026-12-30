import Image from 'next/image';
import { Flag, LockKeyhole, Trophy, Eye, ArrowRight } from 'lucide-react';
import { missions, number, updates } from '@/lib/data/game';
import { missionNotes } from '@/lib/data/reference-notes';
import { missionStills } from '@/lib/data/editorial-media';
import achievements from '@/data/wiki/achievements.json';
import badges from '@/data/wiki/achievement-badges.json';
import { MissionCheck, MissionProgressProvider } from './MissionCheck';
import { LocationTable } from './ReferenceDetails';
import ProgressionPlanner from '@/page/tools/ProgressionPlanner';
import { AchievementConfig, MissionConfig } from './GameConfigDetails';
import styles from '@/style/page/content/content.module.css';

const icons: Record<string, string> = badges;

export function MissionCollection() {
  return <MissionProgressProvider><div className={styles.editorialList}>
    <details className={styles.contextTool} id="operation-plan"><summary>Mission and equipment planner</summary><ProgressionPlanner/></details>
    <nav className={styles.jumpLinks} aria-label="Jump to a mission">{missions.map(mission =>
      <a key={mission.slug} href={'#'+mission.slug}>{mission.title}</a>)}</nav>
    {missions.map(mission => {
      const [file,alt] = missionStills[mission.slug];
      return <article key={mission.slug} className={styles.missionStory} id={mission.slug}>
        <figure><div className={styles.storyPhoto}><Image unoptimized src={'/images/gameplay/'+file+'.webp'}
          alt={alt} fill sizes="(max-width:768px) 100vw, 38vw"/></div><figcaption>{alt}</figcaption></figure>
        <div className={styles.storyCopy}>
          <a className={styles.eyebrow} href={'/interactive-map#'+mission.region.toLowerCase().replaceAll(' ','-')}><Flag size={15}/>{mission.region}</a>
          <h2>{mission.title}</h2><p>{mission.description}</p>
          {mission.price!==null&&<p className={styles.payout}>Fixed payout · {number(mission.price)}</p>}
          <ul className={styles.objectiveList}>{mission.objectives.map(([name,target,reward])=><li key={name}>
            <strong>{name}</strong><span>{target}{reward!=='—'&&reward!=='None'?' · '+reward:''}</span>
          </li>)}</ul>
          <details><summary>Walkthrough and coordinates</summary>
            {missionNotes[mission.slug]&&<p>{missionNotes[mission.slug]}</p>}
            <ol className={styles.steps}>{mission.steps.map(step=><li key={step}>{step}</li>)}</ol>
            <LocationTable path={'/missions#'+mission.slug}/>
            {mission.notice&&<p>{mission.notice.text}</p>}
          </details>
          <MissionCheck slug={mission.slug}/>
          <details className={styles.configSection}><summary>Objective thresholds and rewards</summary><MissionConfig slug={mission.slug} objectives={mission.objectives}/></details>
        </div>
      </article>;
    })}
  </div></MissionProgressProvider>;
}

const patchLinks:Record<string,[string,string][]> = {
  'december-20-fix-update':[['Fleet budget','/tools/progression-planner'],['Paint studio','/tools/paint-customizer'],['Excavator controls','/tools/excavator-trainer']],
  'december-13-workshop-update':[['Workshop guide','/guides/mods-and-workshop']],
  'december-10-fix-update':[['Sand Beach','/missions#sand-beach'],['Track Feeder','/machines/track-feeder'],['Achievements','/wiki/achievements']]
};

export function UpdateTimeline() {
  return <ol className={styles.timeline} aria-label="Dirt Town release timeline">
    {updates.map(update=><li key={update.slug} id={update.slug}>
      <article className={styles.sheet}>
        <div className={styles.timelineMeta}>
          {update.date?<time dateTime={update.date}>{new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'UTC'}).format(new Date(update.date))}</time>:<span>Upcoming</span>}
          <span>{update.type}</span>
        </div>
        <h2>{update.title}</h2><p>{update.description}</p>{patchLinks[update.slug]?<>
            <ul className={styles.changes}>{update.body.split(/(?<=\.) (?=[A-Z])/).map(line=><li key={line}>{line}</li>)}</ul>
            <div className={styles.patchLinks}>{patchLinks[update.slug].map(([label,path])=><a key={path} href={path}>{label} <ArrowRight size={14}/></a>)}</div>
          </>:<p>{update.body}</p>}
        <a href={update.source}>Read the official announcement ↗</a>
      </article>
    </li>)}
  </ol>;
}

export function AchievementCollection() {
  const active=achievements.filter(([name])=>name!=='Motocross');
  const hidden=active.filter(([,condition])=>condition.endsWith('Hidden.')).length;
  return <>
    <div className={styles.awardTotals}>
        <div><Trophy aria-hidden="true"/><strong>{active.length}</strong> Steam achievements</div>
        <div><Eye aria-hidden="true"/><strong>{active.length-hidden}</strong> Public</div>
        <div><LockKeyhole aria-hidden="true"/><strong>{hidden}</strong> Hidden</div>
      </div>
      <p className={styles.count}>Motocross was retired on December 10. As of build 27535554, vehicle mods allow achievements, while subscribed Workshop worlds disable them.</p>
    <section className={styles.badgeGrid} aria-label="Steam achievements">
      {active.map(([name,condition])=><article key={name} className={styles.badgeCard}>
        <div className={styles.badgeIcon}>{icons[name] ? <Image unoptimized src={'/images/achievements/'+icons[name]} alt={'Dirt Town achievement badge for '+name} width={64} height={64}/>
          : <LockKeyhole aria-hidden="true" size={26}/>}</div>
        <div><h2>{name}</h2><p>{condition.replace(/ Hidden\.$/,'')}</p>{condition.endsWith('Hidden.')&&<small className={styles.secret}>Hidden</small>}</div>
      </article>)}
    </section>
    <AchievementConfig/>
  </>;
}
