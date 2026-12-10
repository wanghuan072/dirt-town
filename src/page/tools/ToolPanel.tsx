import pack from '@/data/game-config/pack.json';
import Calculators from './Calculators';
import Equipment from './Equipment';
import PaintCustomizer from './PaintCustomizer';
import { paintGeometry } from '@/lib/data/paint-geometry';
import ControlSettings from './ControlSettings';
import ProgressionPlanner from './ProgressionPlanner';
import RoadPlanner from './RoadPlanner';
import RoadGrade from './RoadGrade';
import AttachmentFinder from './AttachmentFinder';
import {attachmentOptions} from './attachment-options';
import {materials} from '@/lib/data/game';
import {roadSoils,rollerCompactionDepth} from '@/lib/data/road-materials';
import ExcavatorTrainer from './ExcavatorTrainer';
import LoaderTrainer from './LoaderTrainer';
import { MissionProgressProvider } from '@/page/content/MissionCheck';
import styles from '@/style/page/tools/workshop.module.css';
export default function ToolPanel({slug}:{slug:string}) {
  switch(slug) {
    case 'grade-calculator': return <div className={styles.roadWorkshop}>
      <nav className={styles.workNav} aria-label="Road planning sections">
        <a href="#grade">Grade &amp; surfacing</a><a href="#earthworks">Cut &amp; fill</a>
      </nav>
      <RoadGrade materials={materials.map(({slug,title,density})=>({slug,title,density}))}/>
      <RoadPlanner soils={roadSoils} rollerDepth={rollerCompactionDepth}/>
      <div className={styles.method}><p>Layer depths and grade references come from the road configuration. Swell and compaction settings come from the material and roller configurations. Station volumes are geometric estimates for player-built routes.</p>
        <a className={styles.inlineLink} href="/guides/complete-beginners-guide#step-6">Road building guide →</a></div>
    </div>;
    case 'profit-calculator': return <Calculators/>;
    case 'attachment-finder': return <AttachmentFinder items={attachmentOptions}/>;
    case 'machine-comparison': return <Equipment/>;
    case 'paint-customizer': return <PaintCustomizer geometry={paintGeometry}/>;
    case 'excavator-trainer': return <>
      <ExcavatorTrainer geometry={paintGeometry.excavator} config={pack.machines.excavator.groups.arm}/>
      <section id="control-settings"><ControlSettings groups={pack.bindings}/></section>
    </>;
    case 'wheel-loader-trainer': return <LoaderTrainer geometry={paintGeometry.loader} config={pack.machines['large-wheel-loader'].groups}/>;
    case 'progression-planner': return <MissionProgressProvider><ProgressionPlanner/></MissionProgressProvider>;
  }
}
