import EquipmentGallery from '@/components/content/EquipmentGallery';
import { missions, number, regions } from '@/lib/data/game';
import { SiteConfig } from '@/page/content/GameConfigDetails';
import MapPicker from './MapPicker';
import Calculators from '@/page/tools/Calculators';
import styles from '@/style/page/content/content.module.css';

export default function InteractiveMap() {
  return <>
    <MapPicker regions={regions}/>
    {regions.map(region => <section key={region.slug} className={styles.sheet}>
      <h2>{region.title} missions</h2>
      <div className={styles.table}><table>
        <thead><tr><th scope="col">Mission</th><th scope="col">Task</th><th scope="col">Fixed payout</th></tr></thead>
        <tbody>{missions.filter(mission => mission.region === region.title).map(mission => <tr key={mission.slug}>
          <th scope="row"><a href={'/missions#'+mission.slug}>{mission.title}</a></th>
          <td>{mission.description}</td><td>{mission.price === null ? 'None' : number(mission.price)}</td>
        </tr>)}</tbody>
      </table></div>
      {region.slug==='valley'&&<details className={styles.contextTool} id="valley-haul-calculator">
        <summary>Valley haul and income calculator</summary><Calculators/>
      </details>}
      <SiteConfig region={region}/>
      <EquipmentGallery path={'/maps/'+region.slug}/>
    </section>)}
    <section className={styles.sheet} id="badlands">
      <h2>Badlands starting equipment</h2>
      <p>Look for the pickup, Forward Station and dirt bike when you start a Badlands save. The December 7 patch lists this starting lineup. Map pins here are available for Valley and Flower Hill.</p>
      <EquipmentGallery path="/maps/badlands"/>
    </section>
    <section className={styles.sheet} id="community">
      <h2>Community sites</h2>
      <p>Browse the Sites category in Steam Workshop, then open subscribed sites from the in-game site register.</p>
      <a href="/guides/complete-beginners-guide#step-7">Site editor guide →</a>
    </section>
  </>;
}
