export type RoadInput = {length:number;start:number;end:number;interval:number;width:number;depth:number;density:number;capacity:number};
export function calculateRoad(input:RoadInput) {
  const {length,start,end,interval,width,depth,density,capacity}=input;
  if(!Object.values(input).every(Number.isFinite)||length<=0||interval<=0||width<=0||depth<0||density<=0||capacity<=0)return null;
  const rise=end-start;
  const grade=rise/length;
  const volume=length*width*depth;
  const weight=volume*density/1000;
  const intervals=length/interval;
  const segments=Math.max(1,Math.ceil(intervals-intervals*Number.EPSILON*2));
  if(!Number.isFinite(segments)||segments>1000)return null;
  const stakes=Array.from({length:segments+1},(_,index)=>{
    const distance=index===segments?length:index*interval;
    return {distance,elevation:start+distance*grade};
  });
  const trips=Math.ceil(volume/capacity);
  if(![rise,grade,volume,weight,trips,(grade*100),...stakes.map(stake=>stake.elevation)].every(Number.isFinite))return null;
  return {grade:grade*100,angle:Math.atan(grade)*180/Math.PI,volume,weight,trips,stakes};
}
export type HaulInput = {price:number;density:number;volume:number;fill:number;capacity:number;minutes:number;target:number;cost:number};
export function calculateHaul(input:HaulInput) {
  const {price,density,volume,fill,capacity,minutes,target,cost}=input;
  if(!Object.values(input).every(Number.isFinite)||price<0||density<=0||volume<=0||fill<0||fill>100||capacity<=0||minutes<=0||target<0||cost<0)return null;
  const payload=Math.min(capacity,volume*fill/100*density/1000);
  const gross=payload*price;
  const net=gross-cost;
  const hourly=gross*60/minutes;
  const netHourly=net*60/minutes;
  const trips=target===0?0:net>0?Math.ceil(target/net):null;
  if(![payload,gross,net,hourly,netHourly,trips??0].every(Number.isFinite))return null;
  return {payload,gross,net,hourly,netHourly,trips};
}

// Public build 27535554 specifies only slots 1–8 and 20.
// A quote covers the intervening deliveries together, never a guessed fee curve.
export function deliveryBudget(count:number, units:number, bike:boolean, quote:number) {
  if(bike)return {over:false,middle:0,delivery:0};
  if(count+units>20)return {over:true,middle:0,delivery:null};
  const first=Math.max(0,Math.min(units,8-count));
  const last=units>0&&count+units===20?1:0;
  const middle=units-first-last;
  const known=first*200+last*1000;
  const delivery=middle===0?known:Number.isFinite(quote)&&quote>0?known+quote:null;
  return {over:false,middle,delivery};
}
