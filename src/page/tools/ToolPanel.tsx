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
      <RoadGrade materials={materials.filter(item=>item.slug!=='roadmix').map(({slug,title,density})=>({slug,title,density}))}/>
      <RoadPlanner soils={roadSoils} rollerDepth={rollerCompactionDepth}/>
      <div className={styles.method}><p>Build 27535554 uses Gravel in place of Road Mix for dirt roads and paths. Preset layer depths, grade, bulk densities, swell and compaction references use the launch configuration. Use Custom layer for measurements from your current save. Station volumes are geometric estimates. Dirt firms sooner under traffic and a loaded hauler leaves roughly half the rut depth on packed dirt. This observation does not halve fill volume or change the compaction factor. Thin gravel on built-up dirt stays gravel. The December 13 build merges soil layers below 5 mm into adjacent soil.</p>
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
