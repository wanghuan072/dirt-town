import config from '@/data/game-config/roads.json';
import {cutFillCrossing} from '@/lib/tools/road-profile';
import styles from '@/style/page/tools/workshop.module.css';

export const format = (value:number) => value.toLocaleString('en-US',{maximumFractionDigits:2});
const mainGrade=config.grade.main*100;
const maxGrade=config.grade.max*100;

export function GradeStatus({grade}:{grade:number}) {
  const slope=Math.abs(grade);
  const level=slope>maxGrade+1e-9?'steep':slope>mainGrade+1e-9?'mid':'main';
  return <span className={styles.badge} data-level={level}>
    {level==='steep'?('Over '+maxGrade+'% reference'):level==='mid'?('Within '+maxGrade+'% reference'):('Within '+mainGrade+'% main-road reference')}
  </span>;
}

type Point = {distance:number;target:number;ground?:number};

export function ProfileChart({stations}:{stations:Point[]}) {
  const first=stations[0].distance, last=stations.at(-1)!.distance;
  const heights=stations.flatMap(p=>[p.target,p.ground??p.target]);
  const minimum=Math.min(...heights), maximum=Math.max(...heights);
  const pad=(maximum-minimum)*.15||.5;
  const low=minimum-pad, high=maximum+pad;
  const x=(distance:number)=>62+(distance-first)/(last-first)*475;
  const y=(height:number)=>154-(height-low)/(high-low)*131;
  const line=(key:'ground'|'target')=>stations.map(p=>[x(p.distance),y(p[key]??p.target)].join(',')).join(' ');
  const earthworks=stations[0].ground!==undefined;
  return <figure className={styles.chart}>
    <svg viewBox="0 0 552 188" role="img" aria-label={earthworks?'Ground and design elevations with cut and fill shading':'Design elevation and grade stakes'}>
      {[0,.25,.5,.75,1].map(fraction=>{
        const height=low+(high-low)*fraction;
        const distance=first+(last-first)*fraction;
        return <g key={fraction} className={styles.chartGrid}>
          <path d={`M62 ${y(height)}H537 M${x(distance)} 23V154`}/>
          <text x="57" y={y(height)+4} textAnchor="end">{format(height)}</text>
          <text x={x(distance)} y="174" textAnchor={fraction===1?'end':'middle'}>{format(distance)}</text>
        </g>;
      })}
      {earthworks&&stations.slice(1).flatMap((end,i)=>{
        const start=stations[i];
        const deltaA=start.target-start.ground!, deltaB=end.target-end.ground!;
        const split=cutFillCrossing(deltaA,deltaB);
        const points=split===null?[start,end]:[start,{
          distance:start.distance+(end.distance-start.distance)*split,
          target:start.target+(end.target-start.target)*split,
          ground:start.target+(end.target-start.target)*split,
        },end];
        return points.slice(1).map((b,index)=>{
          const a=points[index];
          return <polygon key={i+'-'+index} fill={(a.target-a.ground!)+(b.target-b.ground!)<0?'#d48a54':'#8eb799'}
            opacity=".62" points={[[x(a.distance),y(a.ground!)],[x(b.distance),y(b.ground!)],
              [x(b.distance),y(b.target)],[x(a.distance),y(a.target)]].map(p=>p.join(',')).join(' ')}/>;
        });
      })}
      {earthworks&&<polyline points={line('ground')} fill="none" stroke="#9c4e24" strokeWidth="2" strokeDasharray="5 4"/>}
      <polyline points={line('target')} fill="none" stroke="#28634a" strokeWidth="2.5"/>
      {stations.length<=80&&stations.map(p=><circle key={p.distance} cx={x(p.distance)} cy={y(p.target)} r="3" fill="#28634a"/>)}
      <text x="9" y="13" className={styles.chartAxis}>Elevation (m)</text>
      <text x="296" y="187" textAnchor="middle" className={styles.chartAxis}>Station (m)</text>
    </svg>
    <figcaption><span data-key="design">Design elevation</span>{earthworks&&<><span data-key="ground">Measured ground</span><span data-key="cut">Cut</span><span data-key="fill">Fill</span></>}</figcaption>
  </figure>;
}
