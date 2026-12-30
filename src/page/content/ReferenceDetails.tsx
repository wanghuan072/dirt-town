import type { Attachment, Machine, Material } from '@/types/content';
import { number, regions } from '@/lib/data/game';
import { fees, panels } from '@/lib/data/paint';
import { machineNotes } from '@/lib/data/reference-notes';
import { unavailableMachineCopy } from '@/lib/data/field-copy';
import ReferencePreview from '@/components/content/ReferencePreview';
import { equipmentImage } from '@/lib/data/equipment-images';
import { attachmentOptions, isStandardAttachment } from '@/page/tools/attachment-options';
import detail from '@/style/page/content/detail.module.css';
import styles from '@/style/page/content/content.module.css';

export function LocationTable({ path }: { path: string }) {
  const points=regions.flatMap(region=>region.points.filter(point=>point[4]===path).map(point=>({region,point})));
  if (!points.length) return null;
  return <div className={styles.table}><table>
    <thead><tr><th scope="col">Location</th><th scope="col">Site</th><th scope="col">X (m)</th><th scope="col">Z (m)</th></tr></thead>
    <tbody>{points.map(({region,point:[label,,x,z]})=><tr key={region.slug+label}>
      <th scope="row">{label}</th><td><a href={'/interactive-map#'+region.slug}>{region.title}</a></td><td>{x}</td><td>{z}</td>
    </tr>)}</tbody>
  </table></div>;
}

export function MachineDetails({ machine }: { machine: Machine }) {
  const notes=machineNotes[machine.slug];
  return <section className={styles.sheet} id="field-guide">
      <h2>How to get and use {machine.title}</h2>
      <p>{machine.acquisition}</p>
      <LocationTable path={'/machines/'+machine.slug}/>
      {notes?.map(note=><p key={note}>{note}</p>)}
      {unavailableMachineCopy[machine.slug]?.map(copy=><p key={copy} data-launch-alternative>{copy}</p>)}
      <div className={styles.links}>
        {machine.slug==='excavator'&&<a href="/missions#rescue-the-excavator">Valley rescue walkthrough →</a>}
        {machine.slug==='dirt-bike'&&<a href="/wiki/achievements">Dirt Bike achievements →</a>}
         {machine.slug==='dirt-bike'&&<a href="/tools/paint-customizer#dirt-bike">Preview bike paint →</a>}
        {machine.slug==='snowmobile'&&<a href="/guides/winter-update">Winter Playtest →</a>}
        {machine.slug==='large-wheel-loader'
          ? <a href="/tools/wheel-loader-trainer">Practice driving and loading →</a>
          : <a href={machine.slug==='excavator'?'/tools/excavator-trainer':'/tools/excavator-trainer#control-settings'}>{machine.slug==='excavator'?'Practice digging and loading':'Controls and input settings'} →</a>}
        <a href="/tools/machine-comparison">Compare machine specs →</a>
      </div>
    </section>;
}

export function MachineAttachments({ machine, attachments }: { machine: Machine; attachments: Attachment[] }) {
  const paint=panels[machine.slug];
  return <section className={styles.sheet} id="attachments">
      <h2>Compatible attachments</h2>
      {!!attachments.length&&<p>{machine.available===false
        ? attachments.length+' fit entries in the game files.'
        : attachments.filter(item=>item.available!==false).length+' available at launch out of '+attachments.length+' configured fits.'}</p>}
      {attachments.length ? <div className={detail.compatibility}>{attachments.map(item=>{
        const path='/wiki/attachments/'+item.slug;
        const acquisition=item.available===false?'Game files only':item.price===null?(isStandardAttachment(item.slug)?'Standard equipment':'No shop listing')
          :number(item.price)+(item.site?' or find on '+item.site:' in shop');
        return <a key={item.slug} href={path}>
          <ReferencePreview path={path}/>
          <span><strong>{item.title}</strong><small>{item.type} · {acquisition}</small></span>
        </a>;
      })}</div> : <p>No compatible add-ons are listed for this model in the launch configuration.</p>}
      {paint&&<><h3 className={styles.swatchHeading}>Paint shop</h3><p>{Object.keys(paint).length} paintable panels. The station charges {fees.panel} per panel and {fees.color} per color.</p>
        <div className={styles.links}><a href={'/tools/paint-customizer#'+machine.slug}>Open the 3D paint preview →</a></div></>}
    </section>;
}

export function AttachmentDetails({ attachment, machines }: { attachment: Attachment; machines: Machine[] }) {
  const sites=attachmentOptions.find(item=>item.slug===attachment.slug)?.sites??[];
  return <section className={styles.sheet} id="field-guide">
    <h2>Fit and acquisition</h2>
    <p>{attachment.available===false?'The launch files list these fits. A playable spawn or shop listing has not been confirmed.'
      : attachment.price===null?(isStandardAttachment(attachment.slug)?'This is part of the machine’s standard equipment.':'Check the compatible machine’s setup. This item has no separate shop listing.')
      : 'The Forward Station shop lists this item for '+number(attachment.price)+'.'}</p>
    {attachment.slug==='tiltrotator'&&<p>Set the tiltrotator down to detach it and pin it again when needed. The lifting hook stays fitted. December 20 doubled gamepad tilt speed and increased rotation speed by 20%.</p>}
    {attachment.slug==='breaker'&&<p>The December 10 fix keeps loose pieces closer to the cut when a rock crumbles into gravel. You can also bind the breaker lever to one joystick button.</p>}
    {attachment.slug==='winch'&&<p>Wrap the hook round a standing tree and take up slack gently. The December 20 truck winch pays out and reels in twice as fast. A sharp jolt can pull the tree down.</p>}
    {attachment.slug==='tipper-body'&&<p>Attach a chain to the tipper bar. Check Tailgate lock in Controls before hauling. Arm lock has a separate binding.</p>}
    {attachment.slug==='creek-pipe'&&<p>Lay sections end to end to carry water. The Materials shop also sells a smaller pipe at two thirds of the original size.</p>}
    {attachment.note&&<p>{attachment.note}</p>}
    {sites.length>0&&<div className={styles.table}><table>
      <thead><tr><th scope="col">Site placement</th><th scope="col">X (m)</th><th scope="col">Z (m)</th></tr></thead>
      <tbody>{sites.map(site=><tr key={site.slug}><th scope="row"><a href={'/interactive-map#'+site.slug}>{site.title}</a></th>
        <td>{site.x}</td><td>{site.z}</td></tr>)}</tbody>
    </table></div>}
    {machines.length>0&&<>
      <h3>Compatible machines</h3>
      <div className={detail.compatibility}>{machines.map(machine=>{
        const path='/machines/'+machine.slug;
        return <a key={machine.slug} href={path}>
          {equipmentImage(path)&&<ReferencePreview path={path}/>}
          <span><strong>{machine.title}</strong><small>{machine.type}</small></span>
        </a>;
      })}</div>
    </>}
  </section>;
}

export function MaterialDetails({ material }: { material: Material }) {
  return <section className={styles.sheet} id="field-guide">
    <h2>In-game use and haul planning</h2>
    <dl className={styles.stats}>
      <div><dt>Mass of 1 m³</dt><dd>{number(material.density,'kg')}</dd></div>
      <div><dt>Volume of 10 t</dt><dd>{(10000/material.density).toFixed(2)} m³</dd></div>
      {material.price!==null&&<div><dt>Base sale value for 10 t</dt><dd>{number(material.price*10)}</dd></div>}
    </dl>
    <div className={styles.links}><a href="/tools/profit-calculator">Estimate a haul →</a>
      {['azurite','ironstone','northeast-ironstone'].includes(material.slug)&&<a href="/missions#ore">Valley Ore contract →</a>}
      {['quartz','quartz-gravel'].includes(material.slug)&&<a href="/missions#quartz">Valley Quartz contract →</a>}
       {material.slug==='snow'&&<a href="/guides/winter-update">What the winter Playtest shows →</a>}
      {material.slug==='sand'&&<><a href="/missions#sand-haul-and-more">Flower Hill sand haul →</a><a href="/missions#sand-beach">Valley Sand Beach →</a></>}
    </div>
  </section>;
}
