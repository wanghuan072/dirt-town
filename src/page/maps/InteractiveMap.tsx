import EquipmentGallery from '@/components/content/EquipmentGallery';
import { regions } from '@/lib/data/game';
import { SiteConfig } from '@/page/content/GameConfigDetails';
import MapPicker from './MapPicker';
import styles from '@/style/page/content/content.module.css';

export default function InteractiveMap() {
  return <>
    <MapPicker regions={regions}/>
    {regions.map(region => <section key={region.slug} className={styles.sheet}>
      <h2>{region.title} missions</h2>
      {region.slug==='valley'?<>
        <p>On Valley, use the map to scout the excavator rescue, the ore deposits and the load-out.</p>
        <p>Check delivery targets, payouts and walkthroughs in <a href="/missions">Dirt Town Missions</a>.</p>
        <p id="valley-haul-calculator">Use the <a href="/tools/profit-calculator">Profit Calculator</a> to turn payload and trip time into a haul estimate.</p>
      </>:<p>Locate the sand deposit and the approach to the river on Flower Hill. Read the <a href="/missions#sand-haul-and-more">sand haul and jump objectives</a> before starting.</p>}
      <SiteConfig region={region}/>
      <EquipmentGallery path={'/maps/'+region.slug}/>
    </section>)}
    <section className={styles.sheet} id="badlands">
      <h2 id="badlands-starting-equipment">Badlands starting equipment</h2>
      <p>Look for the pickup, Forward Station and dirt bike when you start a Badlands save. The December 7 patch lists this starting lineup. Map pins here are available for Valley and Flower Hill.</p>
      <EquipmentGallery path="/maps/badlands" labelledBy="badlands-starting-equipment"/>
    </section>
    <section className={styles.sheet} id="community">
      <h2>Community sites</h2>
      <p>Browse the Sites category in Steam Workshop, then open subscribed sites from the in-game site register.</p>
      <a href="/guides/complete-beginners-guide#step-7">Site editor guide →</a>
    </section>
  </>;
}
