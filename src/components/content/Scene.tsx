import Image from 'next/image';
import styles from '@/style/content/scene.module.css';
const sceneCaptions: Record<string, string> = {
  paint:'Dirt Town pink excavator beside a workshop paint shed',
  grade:'Dirt Town graded dirt road with survey stakes at a mountain quarry',
  attachment:'Dirt Town buckets, breaker and rock claw at a quarry',
  cabin:'Dirt Town worksite cabin in a forest clearing',
  planner:'Dirt Town excavator and cut profiles sketched at a quarry worksite',
};
export default function Scene({art,className,sizes='(max-width:768px) 100vw, 40vw'}:{art:string;className?:string;sizes?:string}) {
  const caption=sceneCaptions[art];
  return <span className={styles.scene+' '+(className??'')}><Image src={'/images/scenes/'+art+'.webp'} alt={caption} fill sizes={sizes}/><span className={styles.label} aria-hidden="true">{caption}</span></span>;
}
