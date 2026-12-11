import Image from 'next/image';
import { Tractor, Truck } from 'lucide-react';
import { equipmentImage, equipmentAlt } from '@/lib/data/equipment-images';
import { attachments, machines, materials, missions, regions } from '@/lib/data/game';
import type { Region } from '@/types/content';
import styles from '@/style/content/reference.module.css';

function CoordinatePreview({ region, path }: { region: Region; path: string }) {
  const [minX, minZ, maxX, maxZ] = region.bounds;
  const focusPath = path==='/missions/crusher' ? '/machines/wheeled-crusher' : path;
  const markerPath = path==='/missions/ore' ? '/machines/track-feeder' : focusPath;
  return <>
    <div className={styles.plot} aria-hidden="true">
      {region.points.map(([name, category, x, z, href])=><span
        key={name}
        data-category={category}
        data-focus={href===markerPath}
        style={{left:`${(x-minX)/(maxX-minX)*100}%`,top:`${(z-minZ)/(maxZ-minZ)*100}%`}}
      />)}
    </div>
    <span className={styles.plotNorth} aria-hidden="true">N ↑</span>
    <span className={styles.label}>{region.title} coordinate preview</span>
  </>;
}

export default function ReferencePreview({ path, large }: { path: string; large?: boolean }) {
  const [, section, group, nested] = path.split('/');
  const machine = section==='machines' ? machines.find(item=>item.slug===group) : undefined;
  const attachment = group==='attachments' ? attachments.find(item=>item.slug===nested) : undefined;
  const material = group==='materials' ? materials.find(item=>item.slug===nested) : undefined;
  const mission = section==='missions' ? missions.find(item=>item.slug===group) : undefined;
  const region = regions.find(item=>section==='maps' ? item.slug===group : item.title===mission?.region);
  const image = equipmentImage(path);
  if (attachment?.slug === 'blade') return <div className={styles.preview+' '+styles.paintPanel} data-large={large}>
    <Image src="/images/wiki/dozer-blade-panel.png" width={245} height={206} alt="Dirt Town Crawler Dozer blade paint panel"/>
    <span className={styles.label}>Blade paint panel</span>
  </div>;
  if (image) return <div className={styles.preview+' '+styles.equipmentPhoto} data-large={large}>
    <Image src={image} unoptimized width={640} height={480} loading={large?'eager':'lazy'}
      alt={equipmentAlt(image)}/>
  </div>;
  if (region) return <div className={styles.preview+' '+styles.map} data-large={large}><CoordinatePreview region={region} path={path}/></div>;
  const illustration = material ? '/images/wiki/materials/'+material.slug+'.webp'
    : attachment ? '/images/wiki/attachments/'+attachment.slug+'.webp' : undefined;
  if (illustration) return <div className={styles.preview+' '+styles.illustration} data-large={large}>
    <Image src={illustration} unoptimized fill
      sizes={large?'(max-width:768px) 100vw, 50vw':'(max-width:768px) 90vw, 30vw'}
      alt={material?`Dirt Town ${material.title} terrain material`:`Dirt Town ${attachment?.title} attachment shown on its own`}/>
    <span className={styles.label}>{material?.title??attachment?.title}</span>
  </div>;
  if (!machine) return null;
  const Icon = machine.type==='Hauling' ? Truck : Tractor;
  const highlight=machine.specs?.[0];
  return <div className={styles.preview+' '+styles.equipment} data-large={large}>
    <Icon aria-hidden="true" size={52} strokeWidth={1.25}/>
    {highlight&&<div className={styles.highlight}><span>{highlight[0]}</span><strong>{highlight[1]}</strong></div>}
  </div>;
}
