'use client';

import { useSyncExternalStore } from 'react';
import type { Region } from '@/types/content';
import MapViewer from './MapViewer';
import styles from '@/style/page/content/content.module.css';
import viewer from '@/style/page/content/map-viewer.module.css';

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

export default function MapPicker({ regions }: { regions: Region[] }) {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => '');
  const region = regions.find(item => item.slug === hash) ?? regions[0];
  const [minX, minZ, maxX, maxZ] = region.bounds;
  return <section className={styles.sheet+' '+viewer.workspace}>
    <div className={viewer.heading}><div>
      <h2>{region.title}</h2>
      <p>{maxX-minX} x {maxZ-minZ} m / In-game paper map</p>
    </div>
    <nav className={styles.mapPicker} aria-label="Choose a site">
      {regions.map(site => <a key={site.slug} id={site.slug} href={'#'+site.slug}
        aria-current={site.slug === region.slug ? 'location' : undefined}>{site.title}</a>)}
    </nav>
    </div>
    <MapViewer key={region.slug} region={region}/>
    <p className={styles.mapDimensions}>The paper map shows a captured save. Resource pins mark approximate deposit locations.</p>
  </section>;
}
