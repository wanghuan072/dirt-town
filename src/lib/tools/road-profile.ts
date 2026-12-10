export type Station={distance:number;ground:number;target:number};
export function roadProfile(stations:Station[],width:number) {
  if(!Number.isFinite(width)||width<=0||stations.length<2||
     stations.some((station,i)=>!Object.values(station).every(Number.isFinite)||station.distance<0||
       (i>0&&station.distance<=stations[i-1].distance)))return null;
  const segments=stations.slice(1).map((end,i)=>{
    const start=stations[i];
    const length=end.distance-start.distance;
    const a=start.target-start.ground,b=end.target-end.ground;
    const footprint=length*width;
    let cut:number,fill:number;
    const split=cutFillCrossing(a,b);
    if(split!==null){
      const first=Math.abs(a)*footprint*split/2;
      const second=Math.abs(b)*footprint*(1-split)/2;
      cut=a<0?first:second;fill=a>0?first:second;
    }else{
      const volume=(a+b)*footprint/2;
      fill=Math.max(0,volume);cut=Math.max(0,-volume);
    }
    return {start:start.distance,end:end.distance,grade:(end.target-start.target)/length*100,cut,fill};
  });
  const cut=segments.reduce((total,segment)=>total+segment.cut,0);
  const fill=segments.reduce((total,segment)=>total+segment.fill,0);
  return [cut,fill,...segments.map(segment=>segment.grade)].every(Number.isFinite)?{cut,fill,segments}:null;
}

export function cutFillCrossing(a:number,b:number) {
  return (a<0&&b>0)||(a>0&&b<0)?Math.abs(a)/(Math.abs(a)+Math.abs(b)):null;
}

export function looseCutVolume(bankVolume:number,swell:number|null) {
  if(swell===null||!Number.isFinite(swell)||swell<0)return null;
  const loose=bankVolume*(1+swell);
  return Number.isFinite(loose)?loose:null;
}

export function looseFillVolume(designVolume:number,measuredReductionPercent:number|null) {
  if(measuredReductionPercent===null||!Number.isFinite(measuredReductionPercent)
    ||measuredReductionPercent<0||measuredReductionPercent>=100)return null;
  const loose=designVolume/(1-measuredReductionPercent/100);
  return Number.isFinite(loose)?loose:null;
}
