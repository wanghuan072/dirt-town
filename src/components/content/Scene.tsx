import Image from 'next/image';
import styles from '@/style/content/scene.module.css';
export default function Scene({art,alt,className,sizes='(max-width:768px) 100vw, 40vw'}:{art:string;alt:string;className?:string;sizes?:string}) {
  return <span className={styles.scene+' '+(className??'')}><Image src={'/images/scenes/'+art+'.webp'} alt={alt} fill sizes={sizes}/><span className={styles.label}>Illustration</span></span>;
}
