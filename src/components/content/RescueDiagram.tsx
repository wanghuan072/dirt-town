import pack from '@/data/game-config/pack.json';
import { regions } from '@/lib/data/game';
import styles from '@/style/content/reference.module.css';

export default function RescueDiagram() {
  const { x, z, sx, sz, yaw_deg } = pack.missions['rescue-the-excavator'].tasks[0].fields;
  const excavator = regions.find(region => region.slug === 'valley')?.points.find(point => point[4] === '/machines/excavator');
  if (!excavator) return null;
  const [, , machineX, machineZ] = excavator;
  const extent = 140;
  return <figure className={styles.rescue}>
    <div className={styles.rescuePlot} aria-hidden="true">
      <span className={styles.plotNorth}>N ↑</span>
      <span className={styles.rescueZone} style={{ width: sx / extent * 100 + '%', height: sz / extent * 100 + '%', transform: 'translate(-50%,-50%) rotate(' + yaw_deg + 'deg)' }}/>
      <span className={styles.rescueCenter}/>
      <span className={styles.rescueMachine} style={{ left: 50 + (machineX - x) / extent * 100 + '%', top: 50 + (machineZ - z) / extent * 100 + '%' }}/>
    </div>
    <figcaption>
      <strong>Excavator rescue area</strong>
      <span><i aria-hidden="true"/> Rescue zone · {sx} × {sz} m</span>
      <span><i aria-hidden="true"/> Excavator · X {machineX}, Z {machineZ}</span>
    </figcaption>
  </figure>;
}
