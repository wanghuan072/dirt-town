import Image from 'next/image';
import badges from '@/data/wiki/achievement-badges.json';
import ReferencePreview from './ReferencePreview';
import styles from '@/style/content/reference.module.css';

export default function WikiTopicPreview({ path }: { path: string }) {
  if (path === '/wiki/attachments') return <ReferencePreview path="/wiki/attachments/rock-claw"/>;
  if (path === '/wiki/materials') return <ReferencePreview path="/wiki/materials/azurite"/>;
  if (path === '/wiki/achievements') return <div className={styles.badgeDisplay}>
    {Object.entries(badges).slice(0, 3).map(([name,file])=><Image unoptimized key={file} src={'/images/achievements/'+file} width={64} height={64} alt={'Dirt Town achievement badge for '+name}/>)}
  </div>;
  return null;
}
