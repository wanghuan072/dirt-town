import Image from 'next/image';
import styles from '@/style/content/scene.module.css';
const sceneAlts: Record<string, string> = {
  paint:'Dirt Town artwork showing a pink tracked excavator beside a paint shed',
  grade:'Dirt Town artwork showing a graded dirt road curving past survey stakes',
  attachment:'Dirt Town artwork showing buckets, a breaker and a rock claw at a quarry',
  cabin:'Dirt Town artwork showing a wooden worksite cabin in a mountain clearing',
  planner:'Dirt Town artwork showing an excavator sketch and cut profiles on a quarry clipboard',
};
export default function Scene({art,className,sizes='(max-width:768px) 100vw, 40vw'}:{art:string;className?:string;sizes?:string}) {
  return <span className={styles.scene+' '+(className??'')}><Image src={'/images/scenes/'+art+'.webp'} alt={sceneAlts[art]} fill sizes={sizes}/><span className={styles.label}>Concept artwork</span></span>;
}
