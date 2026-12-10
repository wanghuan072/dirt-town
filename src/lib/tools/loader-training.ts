import { emptyExercise, hopper, insideTruckBed, truckBed, type Exercise } from './excavator-training';
import { bucketPoint, createCuttableSoil, sweepBucket, type BucketHull, type Contact, type CuttableSoil, type Profile } from './yard-collision';

export type LoaderConfig = {
  arm: { length: number; lift_min_deg: number; lift_max_deg: number; lift_rate: number; tilt_min_deg: number; tilt_max_deg: number; tilt_rate: number };
  bucket: { half_width: number; lip_z: number };
  wheels: { radius: number; width: number; track: number };
  drive: { top_speed: number; steer_max_deg: number; steer_rate: number; rise_s: number };
};

export type LoaderPose = {
  x: number; z: number; heading: number; steer: number; lift: number; tilt: number; speed: number; travel: number;
};
export type LoaderInput = { throttle: number; steer: number; lift: number; tilt: number; brake: boolean };

export const neutralLoaderInput: LoaderInput = { throttle: 0, steer: 0, lift: 0, tilt: 0, brake: false };
export const initialLoaderPose: LoaderPose = {
  x: 2.15, z: 0, heading: 0, steer: 0, lift: -31, tilt: -2, speed: 0, travel: 0,
};
export const loaderPivot = { x: .22, y: 1.92 };
export const loaderBucketVolume = 1.5;
export const loaderTargetVolume = 4.5;
const rad = Math.PI / 180;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));

export function loaderDeliveryComplete(delivered: number) {
  return delivered >= loaderTargetVolume - .0001;
}

export function loaderProfile(lip: number): Profile {
  return [[-.22,-.025],[lip+.045,-.025],[lip+.05,.045],[.59,.33],[.14,.66],[-.22,.66]];
}

export function loaderBucket(config: LoaderConfig, pose: LoaderPose) {
  const bearing = pose.heading + pose.steer * rad * .5;
  const lift = pose.lift * rad, tilt = pose.tilt * rad;
  const wristX = loaderPivot.x + config.arm.length * Math.cos(lift);
  const wristY = loaderPivot.y + config.arm.length * Math.sin(lift);
  const hull: BucketHull = { origin: { x:pose.x+wristX*Math.cos(bearing), y:wristY, z:pose.z+wristX*Math.sin(bearing) },
    yaw:bearing, pitch:tilt, width:config.bucket.half_width*2, profile:loaderProfile(config.bucket.lip_z) };
  const tip = bucketPoint(hull, config.bucket.lip_z+.05, .045);
  return {
    bearing, wristX, wristY, hull, ...tip,
  };
}

function blendLoader(from: LoaderPose,to: LoaderPose,fraction: number): LoaderPose {
  const blend = (a:number,b:number)=>a+(b-a)*fraction;
  return { x:blend(from.x,to.x),z:blend(from.z,to.z),heading:blend(from.heading,to.heading),steer:blend(from.steer,to.steer),
    lift:blend(from.lift,to.lift),tilt:blend(from.tilt,to.tilt),travel:blend(from.travel,to.travel),speed:to.speed };
}

export function advanceLoader(config: LoaderConfig, pose: LoaderPose, input: LoaderInput, load: number, elapsed: number, resistance = 0, pile?: CuttableSoil) {
  const dt = clamp(elapsed, 0, .05);
  const steering = config.drive.steer_max_deg * input.steer;
  const steer = pose.steer + clamp(steering - pose.steer, -config.drive.steer_rate / rad * dt, config.drive.steer_rate / rad * dt);
  const payload = load / loaderBucketVolume;
  const speedLimit = Math.min(config.drive.top_speed * .28, 4.1) * (1 - .18 * payload)
    * (input.throttle > 0 ? 1 - .72 * resistance : 1);
  const target = input.brake ? 0 : input.throttle * speedLimit * (input.throttle < 0 ? .69 : 1);
  const response = input.brake ? 14 : input.throttle ? 1.7 / config.drive.rise_s : 4.3 + resistance * 8;
  const moving = target + (pose.speed - target) * Math.exp(-response * dt);
  const speed = Math.abs(moving) < .014 ? 0 : moving;
  const heading = pose.heading + speed * Math.sin(steer * rad) * .36 * dt;
  const distance = speed * dt;
  let x = pose.x + Math.cos(heading + steer * rad * .26) * distance;
  let z = pose.z + Math.sin(heading + steer * rad * .26) * distance;
  // Keep the chassis away from the parked truck while allowing the arms to reach across its side.
  const axleX = x + Math.cos(heading) * Math.sign(speed) * 1.55;
  const axleZ = z + Math.sin(heading) * Math.sign(speed) * 1.55;
  const blocked = x < -8.8 || x > 12.4 || z < -7.5 || z > 13.7
    || (axleX > -4.38 && axleX < 1.98 && Math.abs(axleZ - hopper.z) < 1.96);
  if (blocked) { x = pose.x; z = pose.z; }
  const tilt = clamp(pose.tilt + input.tilt * config.arm.tilt_rate / rad * dt, config.arm.tilt_min_deg, config.arm.tilt_max_deg);
  const lift = clamp(pose.lift + input.lift * config.arm.lift_rate / rad * dt * (1 - .19 * payload),
    config.arm.lift_min_deg, config.arm.lift_max_deg);
  if (!speed && steer === pose.steer && lift === pose.lift && tilt === pose.tilt && pose.speed === 0) return { pose, removed:0, contact:null as Contact|null };
  const requested = { x,z,heading:blocked?pose.heading:heading,steer,lift,tilt,speed:blocked?0:speed,travel:pose.travel+(blocked?0:distance) };
  const cutting = tilt >= -19 && tilt <= 40 && (input.throttle > 0 || input.tilt > 0 || input.lift < 0);
  const pullingOut = input.throttle < 0 || (input.throttle === 0 && input.lift > 0);
  const releaseSoil = pullingOut ? dt * 4.5 : 0;
  const steps = Math.max(1,Math.ceil(Math.max(Math.abs(distance)/.025,Math.abs(steer-pose.steer)*2,Math.abs(lift-pose.lift)*2,Math.abs(tilt-pose.tilt))));
  const result = sweepBucket(pose,requested,steps,blendLoader,p=>loaderBucket(config,p).hull,pile,loaderBucketVolume-load+releaseSoil,cutting || pullingOut);
  if (result.contact && speed && (result.pose.x!==requested.x || result.pose.z!==requested.z)) {
    result.pose={...result.pose,speed:0};
    if (result.contact==='soil' && input.throttle<0) {
      // The lift arc initially pushes the linkage forward. Back out of the cut before retrying that arc.
      const reverseOnly={...result.pose,x:requested.x,z:requested.z,travel:requested.travel,speed};
      const backed=sweepBucket(result.pose,reverseOnly,steps,blendLoader,p=>loaderBucket(config,p).hull,pile,
        Math.max(0,loaderBucketVolume-load+releaseSoil-result.removed),true);
      if (backed.pose.x!==result.pose.x || backed.pose.z!==result.pose.z) {
        result.pose=backed.pose;
        result.contact=backed.contact;
        result.removed+=backed.removed;
      }
    }
    if (lift > pose.lift || tilt > pose.tilt) {
      const raised=sweepBucket(result.pose,{...result.pose,lift,tilt},steps,blendLoader,p=>loaderBucket(config,p).hull,pile,
        Math.max(0,loaderBucketVolume-load+releaseSoil-result.removed),pullingOut);
      result.pose=raised.pose;
      result.removed+=raised.removed;
    }
  }
  return result;
}

export const createLoaderStockpile = () => createCuttableSoil('loader');
export type LoaderStockpile = CuttableSoil;
export type LoaderWork = {
  exercise: Exercise; spilled: number; resistance: number; hasDelivered: boolean;
  phase: 'idle' | 'cutting' | 'carrying' | 'unloading' | 'spilling';
};
export const initialLoaderWork: LoaderWork = { exercise: emptyExercise, spilled: 0, resistance: 0, hasDelivered: false, phase: 'idle' };

export function loaderDischarge(config: LoaderConfig, pose: LoaderPose) {
  const tip = loaderBucket(config, pose);
  const vx = Math.cos(tip.bearing) * pose.speed * .56;
  const vz = Math.sin(tip.bearing) * pose.speed * .56;
  const fallTime = (height: number) => (Math.sqrt(.55 ** 2 + 19.62 * Math.max(0, tip.y - height)) - .55) / 9.81;
  const rimTime = fallTime(truckBed.rim);
  const reachesBed = tip.y >= truckBed.rim + .02 && insideTruckBed(tip.x + vx * rimTime, tip.z + vz * rimTime);
  const landing = fallTime(reachesBed ? truckBed.floor : 0);
  return { reachesBed, vx, vz, x: tip.x + vx * landing, z: tip.z + vz * landing };
}

export function canLoadTruck(config: LoaderConfig, pose: LoaderPose) {
  return loaderDischarge(config, pose).reachesBed;
}

export function workLoaderSoil(config: LoaderConfig, pose: LoaderPose, work: LoaderWork, pile: LoaderStockpile, elapsed: number, removed: number): LoaderWork {
  const dt = clamp(elapsed, 0, .05);
  const { exercise } = work;
  const tip = loaderBucket(config, pose);
  const co = Math.cos(tip.bearing), si = Math.sin(tip.bearing);
  const width = config.bucket.half_width;
  const depths = [-.82, -.4, 0, .4, .82].map(lateral => {
    const side = lateral * width;
    return Math.max(0, pile.heightAt(tip.x - si * side + co * .22, tip.z + co * side + si * .22) - tip.y + .06);
  });
  const resistance = clamp(depths.reduce((total, depth) => total + Math.min(.48, depth), 0) / 1.64, 0, 1);
  if (removed > 0) {
    const filled=Math.min(loaderBucketVolume,exercise.bucket+removed);
    const excess = removed-(filled-exercise.bucket);
    return { ...work,resistance,phase:'cutting',spilled:work.spilled+(excess>1e-6?excess:0),
      exercise:{...exercise,bucket:filled} };
  }
  if (exercise.bucket > 0 && pose.tilt < -19) {
    const amount = Math.min(exercise.bucket, dt * (Math.abs(pose.tilt) - 19) * .098);
    const bucket = exercise.bucket - amount < .0001 ? 0 : exercise.bucket - amount;
    const released = exercise.bucket - bucket;
    const reachesBed = canLoadTruck(config, pose);
    const delivered = exercise.delivered + (reachesBed ? released : 0);
    const hasDelivered = work.hasDelivered || reachesBed;
    return {
      resistance, phase: reachesBed ? 'unloading' : 'spilling',
      spilled: work.spilled + (reachesBed ? 0 : released),
      hasDelivered: bucket > 0 && hasDelivered,
      exercise: { bucket, delivered, cycles: exercise.cycles + Number(bucket === 0 && hasDelivered) },
    };
  }
  const phase = exercise.bucket > 0 ? 'carrying' : 'idle';
  return phase === work.phase && resistance === work.resistance ? work : { ...work, phase, resistance };
}
