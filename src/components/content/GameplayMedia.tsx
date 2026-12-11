import { Camera, ExternalLink, Video } from 'lucide-react';
import Image from 'next/image';
import { gameplayFor } from '@/lib/data/gameplay';
import GameplayPlayer from './GameplayPlayer';
import styles from '@/style/content/gameplay.module.css';

export default function GameplayMedia({path}:{path:string}) {
  const items=gameplayFor(path);
  if(!items.length)return null;
  const embeds=items.filter(item=>'embed' in item);
  const references=items.filter(item=>!('embed' in item));
  return <section className={styles.media} aria-labelledby="gameplay-media-heading">
    <h2 id="gameplay-media-heading">{items.every(item=>item.kind==='reference')?'Equipment pictures':'Gameplay videos and images'}</h2>
    {embeds.map(item=><figure key={item.url} className={styles.screenshot}>
      <a href={item.url} aria-label={'View source for '+item.title}>
        <Image unoptimized src={item.embed.src} width={item.embed.width} height={item.embed.height} alt={item.embed.alt}/>
      </a>
      <figcaption>
        <strong>{item.title}</strong>
        <span>{item.author} · <time dateTime={item.date}>{item.date}</time> · {item.edition}</span>
        <span>Display permission · IndieDB platform embed</span>
        <a href={item.url}>IndieDB image page <ExternalLink size={13} aria-hidden="true"/></a>
        <a href="https://rss.indiedb.com/games/dirt-town/images/feed/rss.xml">IndieDB gallery feed <ExternalLink size={13} aria-hidden="true"/></a>
      </figcaption>
    </figure>)}
    {references.length>0&&<ul className={styles.cards}>{references.map(item=>{
      const video='videoId' in item;
      const Icon=video?Video:Camera;
      return <li key={item.id} className={styles.card}>
        <div className={styles.type}><Icon size={16} aria-hidden="true"/><span>{video?'Gameplay video':item.kind==='reference'?'Equipment reference':'Gameplay screenshot'}</span></div>
        <h3>{item.title}</h3>
        <p><strong>{item.author}</strong>{'date' in item&&<span> · <time dateTime={item.date}>{item.date}</time></span>}</p>
        <p>{item.edition}</p>
        {video&&<GameplayPlayer title={item.title} videoId={item.videoId}/>}
        <div className={styles.links}>
          {'imageUrl' in item&&<a href={item.imageUrl}>Open original image <ExternalLink size={13} aria-hidden="true"/></a>}
          <a href={item.url}>{video?'Watch on YouTube':'Open image page'} <ExternalLink size={13} aria-hidden="true"/></a>
        </div>
      </li>;
    })}</ul>}
  </section>;
}
