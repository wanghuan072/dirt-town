import pack from '@/data/game-config/pack.json';
import type { Region } from '@/types/content';
import styles from '@/style/page/content/content.module.css';

type ConfigValue = number | boolean | number[];
type ConfigEntry = { file: string; gameId?: string; groups: Record<string, Record<string, ConfigValue>> };
type ConfigTask = { kind: string; pay: number; fields: Record<string, ConfigValue | undefined>; label?: string; material?: string; machine?: string };
type MapRecord = { id: string; x: number; z: number; yaw: number; ownership?: string; kind?: string };
type SiteEntry = { file: string; mapVersion: string; cellSize: number; groundLayers: { material: string; thickness: number; density: number }[]; spawnInfo: Record<string, { yaw: number; state: string; forwardStation?: boolean }>; spawnRecords: MapRecord[]; placementRecords: MapRecord[] };

const configs: Record<string, Record<string, ConfigEntry>> = {
  machines: pack.machines, attachments: pack.attachments, materials: pack.materials,
};
const sites: Record<string, SiteEntry> = pack.sites;
const missions: Record<string, { file: string; tasks: ConfigTask[] }> = pack.missions;
const labels: Record<string, string> = {
  x: 'X (m)', z: 'Z (m)', sx: 'X extent (m)', sz: 'Z extent (m)',
  yaw_deg: 'Yaw (°)', tonnes: 'Target mass (t)', depth: 'Depth (m)',
  mass: 'Mass (kg)', power: 'Power (W)', top_speed: 'Top speed (m/s)',
  max_speed: 'Maximum speed (m/s)', bulk_density: 'Bulk density (kg/m³)',
  cut: 'Cut resistance (Pa)', bearing: 'Bearing (Pa)', wear: 'Wear',
  unlisted_price: 'Unlisted configuration price', forwardStation: 'Forward Station hitched',
};
const label = (key: string) => labels[key] ?? key.replaceAll('_',' ').replace(/^./,letter=>letter.toUpperCase());
const display = (value: ConfigValue) => Array.isArray(value) ? value.join(' / ') : typeof value==='boolean' ? (value?'Yes':'No') : value.toLocaleString('en-US',{maximumFractionDigits:10});

const machineParameters: Record<string, { group: string; fields: [string, string, string?][] }> = {
  'excavator': {group:'arm',fields:[['boom_min_deg','Minimum boom angle','°'],['boom_max_deg','Maximum boom angle','°'],['pump_power','Hydraulic pump power','W'],['bucket_force','Bucket force','N']]},
  'crawler-dozer': {group:'blade',fields:[['mass','Blade mass','kg'],['tilt_min_deg','Minimum blade tilt','°'],['tilt_max_deg','Maximum blade tilt','°'],['pitch_force','Blade pitch force','N']]},
  'large-wheel-loader': {group:'arm',fields:[['lift_min_deg','Minimum lift angle','°'],['lift_max_deg','Maximum lift angle','°'],['tilt_min_deg','Minimum bucket tilt','°'],['tilt_max_deg','Maximum bucket tilt','°']]},
  'articulated-hauler': {group:'bed',fields:[['mass','Dump bed mass','kg'],['tip_max_deg','Maximum dump angle','°'],['tip_force','Dump actuator force','N']]},
  'single-drum-roller': {group:'vibration',fields:[['drum_mm','Drum vibration','mm'],['rise_s','Vibration ramp-up time','s'],['fall_s','Vibration ramp-down time','s']]},
  'pickup-truck': {group:'winch',fields:[['rated','Rated winch pull','N'],['max_length','Maximum rope length','m'],['rate','Powered spool rate','m/s']]},
  'hooklift-truck': {group:'arm',fields:[['extend','Slide extension','m'],['tip_max_deg','Maximum tip angle','°'],['swing_max_deg','Maximum swing angle','°'],['ram_force','Ram force','N']]},
  screener: {group:'screen',fields:[['deck_m3','Screen deck volume','m³'],['draw_lps','Configured screen draw','L/s'],['fold_deg','Fold angle','°']]},
  'wheeled-crusher': {group:'crush',fields:[['rate_lps','Configured crushing rate','L/s'],['mouth_w_m','Feed mouth width','m'],['mouth_d_m','Feed mouth depth','m']]},
  'track-feeder': {group:'feed',fields:[['rate_lps','Configured feed rate','L/s'],['buffer_l','Feed buffer','L'],['belt_area_m2','Belt area parameter','m²']]},
  'forward-station': {group:'frame',fields:[['mass','Frame mass','kg'],['yaw_max_deg','Maximum hitch yaw','°'],['leg_travel','Support leg travel','m']]},
  'dirt-bike': {group:'dirtbike',fields:[['wheelbase','Wheelbase','m'],['thrust','Configured thrust','N'],['brake','Brake force','N']]},
};

export function MachineWorkingRange({ slug }: { slug: string }) {
  const profile=machineParameters[slug];
  if (!profile) return null;
  const values=configs.machines[slug]?.groups[profile.group];
  if (!values) return null;
  return <section className={styles.sheet} aria-labelledby="working-range">
    <h2 id="working-range">Working equipment and limits</h2>
    <dl className={styles.stats}>{profile.fields.map(([key,title,unit])=>{
      const value=values[key];
      return typeof value==='number'&&<div key={key}><dt>{title}</dt><dd>{display(value)} {unit}</dd></div>;
    })}</dl>
  </section>;
}

export function TechnicalConfig({ family, slug }: { family: 'machines'|'attachments'|'materials'; slug: string }) {
  const record=configs[family][slug];
  if(!record)return null;
  return <section className={styles.sheet} id="game-config">
    <h2>Detailed game settings</h2>
    <p><code>{record.file}</code>{record.gameId&&<> · material ID <code>{record.gameId}</code></>}</p>
    {Object.entries(record.groups).map(([group,fields],index)=><details open={index===0} key={group} className={styles.configSection}>
      <summary>{label(group)} · {Object.keys(fields).length} fields</summary>
      <ConfigTable fields={fields}/>
    </details>)}
  </section>;
}

function ConfigTable({ fields }: { fields: Record<string, ConfigValue | undefined> }) {
  return <div className={styles.table}><table>
    <thead><tr><th scope="col">Parameter</th><th scope="col">Value</th></tr></thead>
    <tbody>{Object.entries(fields).filter((entry): entry is [string, ConfigValue]=>entry[1]!==undefined).map(([key,value])=><tr key={key}>
      <th scope="row">{label(key)}</th><td>{['share','purity'].includes(key)&&typeof value==='number'?display(value*100)+'%':display(value)}</td>
    </tr>)}</tbody>
  </table></div>;
}

export function SiteConfig({ region }: { region: Region }) {
  const site=sites[region.slug];
  if(!site)return null;
  return <section className={styles.sheet} id={region.slug+'-configuration'}>
    <h3>{region.title} map configuration</h3>
    <p><code>{site.file}</code> · map version record {site.mapVersion} · {site.cellSize} m cells.</p>
    <details className={styles.configSection}><summary>Spawn coordinates, heading and ownership</summary><div className={styles.table}><table>
      <thead><tr><th scope="col">Equipment</th><th scope="col">X (m)</th><th scope="col">Z (m)</th><th scope="col">Yaw (°)</th><th scope="col">Starting state</th></tr></thead>
      <tbody>{region.points.map(([name,,x,z,href])=>{
        const info=site.spawnInfo[name];
        return info&&<tr key={name}><th scope="row"><a href={href}>{name}</a></th><td>{x}</td><td>{z}</td>
          <td>{info.yaw}</td><td>{info.state}{info.forwardStation?' · Forward Station hitched':''}</td></tr>;
      })}</tbody>
    </table></div></details>
    <details className={styles.configSection}><summary>Map recipe records</summary>
      <p>The start records include the player position. Placement entries can have different coordinates from the starting position and can include equipment used by the map editor.</p>
      <div className={styles.table}><table>
        <thead><tr><th scope="col">Game ID</th><th scope="col">Record</th><th scope="col">X (m)</th><th scope="col">Z (m)</th><th scope="col">Yaw (°)</th><th scope="col">Ownership</th></tr></thead>
        <tbody>{[...site.spawnRecords,...site.placementRecords].map(row=><tr key={(row.kind??'spawn')+':'+row.id}>
          <th scope="row"><code>{row.id}</code></th><td>{row.kind?label(row.kind)+' placement':'Start'}</td><td>{row.x}</td><td>{row.z}</td><td>{row.yaw}</td><td>{row.ownership?label(row.ownership):'—'}</td>
        </tr>)}</tbody>
      </table></div>
    </details>
    <details className={styles.configSection}><summary>Ground layers</summary><div className={styles.table}><table>
      <thead><tr><th scope="col">Material</th><th scope="col">Thickness (m)</th><th scope="col">Configured density</th></tr></thead>
      <tbody>{site.groundLayers.map((layer,index)=><tr key={index}><th scope="row">{layer.material}</th><td>{layer.thickness}</td><td>{layer.density}</td></tr>)}</tbody>
    </table></div></details>
    {region.slug==='valley'&&<details className={styles.configSection}><summary>Automated load-out settings</summary><p><code>loadout.toml</code></p><ConfigTable fields={pack.loadout}/></details>}
  </section>;
}

export function MissionConfig({ slug, objectives }: { slug: string; objectives: string[][] }) {
  const mission=missions[slug];
  if(!mission)return null;
  return <section className={styles.sheet}>
    <h3>Launch objective parameters</h3>
    <p><code>{mission.file}</code></p>
    {mission.tasks.map((task,index)=><details key={index} className={styles.configSection}>
      <summary>{task.label??objectives[index]?.[0]??label(task.kind)} · {label(task.kind)}</summary>
      {(task.material||task.machine)&&<p>{task.material&&<>Game material <code>{task.material}</code></>}{task.machine&&<a href={'/machines/'+task.machine}>Required machine →</a>}</p>}
      <ConfigTable fields={{...task.fields,fixed_pay:task.pay}}/>
    </details>)}
  </section>;
}

export function ControlsConfig() {
  const names: Record<string, string> = { machines:'All machines', loader:'Wheel loader', mounts:'Mounted equipment', dozer:'Crawler dozer', excavator:'Excavator', feeder:'Track feeder', player:'On foot and general' };
  const bindings: Record<string, Record<string, Record<string,string | number>>> = pack.bindings;
  const deviceBindings = (primary?: string | number, alternate?: string | number) =>
    [primary,alternate].filter(value=>value!==undefined&&value!=='').join(' or ')||'—';
  return <section className={styles.sheet} id="game-config">
    <h2>Default input bindings</h2>
    <p><code>bindings.toml</code> · these are the defaults in the extracted configuration. Custom presets and later builds can differ.</p>
    {Object.entries(bindings).map(([group,actions])=><details key={group} className={styles.configSection} open={group==='machines'}>
      <summary>{names[group]??label(group)} · {Object.keys(actions).length} actions</summary>
      <div className={styles.table}><table><thead><tr><th scope="col">Action</th><th scope="col">Keyboard</th><th scope="col">Gamepad</th><th scope="col">Stick / wheel</th></tr></thead>
        <tbody>{Object.entries(actions).map(([action,device])=><tr key={action}><th scope="row">{label(action)}</th>
          <td>{deviceBindings(device.key,device.key_alt)}</td><td>{deviceBindings(device.pad,device.pad_alt)}</td><td>{deviceBindings(device.stick,device.stick_alt)}</td></tr>)}</tbody>
      </table></div>
    </details>)}
    {Object.entries(pack.controls).map(([group,fields])=><details key={group} className={styles.configSection}>
      <summary>{label(group)} settings · controls.toml</summary><ConfigTable fields={fields}/>
    </details>)}
  </section>;
}

export function AchievementConfig() {
  return <section className={styles.sheet}>
    <h2>Launch achievement thresholds</h2>
    <p><code>achievements.toml</code></p>
    <details className={styles.configSection}><summary>Achievement conditions</summary>
      <ConfigTable fields={Object.fromEntries(Object.entries(pack.achievements.achievements).filter(([,value])=>typeof value==='number')) as Record<string, number>}/>
    </details>
    <details className={styles.configSection}><summary>Historical Motocross and launch resource milestones</summary><div className={styles.table}><table>
      <thead><tr><th scope="col">Game stat</th><th scope="col">Threshold</th></tr></thead>
      <tbody>{pack.achievements.lap.map(lap=><tr key={lap.achievement}><th scope="row">{lap.achievement}</th><td>{lap.track} track · {lap.length} m in under {lap.under_s} s</td></tr>)}
        {pack.achievements.stat.map(stat=><tr key={stat.name}><th scope="row">{stat.name}</th><td>{stat.tiers.map(tier=>tier[0]).join(' / ')}</td></tr>)}</tbody>
    </table></div></details>
  </section>;
}

export function MaterialAliases() {
  const slugs=new Map(Object.entries(configs.materials).map(([slug,record])=>[record.gameId,slug]));
  return <section className={styles.sheet}>
    <h2>Material aliases</h2>
    <p>Alternative IDs in <code>materials/materials.toml</code> resolve to these material records.</p>
    <div className={styles.table}><table><thead><tr><th scope="col">Alias</th><th scope="col">Resolves to</th></tr></thead>
      <tbody>{Object.entries(pack.aliases).map(([alias,id])=><tr key={alias}><th scope="row"><code>{alias}</code></th><td>
        {slugs.has(id) ? <a href={'/wiki/materials/'+slugs.get(id)}><code>{id}</code></a> : <code>{id}</code>}
      </td></tr>)}</tbody></table></div>
  </section>;
}
