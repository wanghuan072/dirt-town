import { byPath } from '@/lib/data/content';
import { equipmentGallery } from '@/lib/data/equipment-images';
import ReferencePreview from './ReferencePreview';
import styles from '@/style/content/reference.module.css';

export default function EquipmentGallery({ path, labelledBy }: { path: string; labelledBy?: string }) {
  const gallery = equipmentGallery(path);
  if (!gallery) return null;
  const headingId = 'equipment-' + path.split('/').at(-1);
  return <section id={labelledBy?headingId:undefined} className={styles.gallery} aria-labelledby={labelledBy??headingId}>
    {!labelledBy&&<h2 id={headingId}>{gallery.heading}</h2>}
    <ul>{gallery.machines.map(slug => {
      const machinePath = '/machines/' + slug;
      return <li key={slug}><a href={machinePath}>
        <ReferencePreview path={machinePath}/>
        <span>{byPath(machinePath)?.title}</span>
      </a></li>;
    })}</ul>
  </section>;
}
