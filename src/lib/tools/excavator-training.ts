import { bucketPoint, hardContact, hopper, stockpile, sweepBucket, truckBed, type BucketHull, type CuttableSoil, type Point, type Profile } from './yard-collision';
export { hopper, stockpile, truckBed, type Point } from './yard-collision';

export type Pose = { boom: number; stick: number; bucket: number; swing: number };
export type ArmConfig = {
  boom_length: number;
  stick_length: number;
  boom_min_deg: number;
  boom_max_deg: number;
  stick_min_deg: number;
  stick_max_deg: number;
  bucket_min_deg: number;
  bucket_max_deg: number;
};
export type Exercise = { bucket: number; delivered: number; cycles: number };
export const targetVolume = 2.25;
export const excavatorBucketVolume = .75;
export const emptyExercise: Exercise = {bucket:0,delivered:0,cycles:0};
export const startPose: Pose = {boom:28,stick:61,bucket:0,swing:0};
export const digPose: Pose = {boom:16,stick:62,bucket:0,swing:0};
export const dumpPose: Pose = {boom:31,stick:71,bucket:-25,swing:90};
export const excavatorProfile: Profile = [[-.15,-.16],[.22,-.20],[1.08,-.10],[.92,.10],[.68,.35],[.31,.53],[-.12,.47],[-.26,.19]];
const bucketWidth = 1.20;
export const excavatorPivot = { x: .66, y: 1.4 };
const radians = (degrees: number) => degrees*Math.PI/180;

export function insideTruckBed(x: number, z: number) {
  return Math.abs(x - hopper.x) <= truckBed.halfLength && Math.abs(z - hopper.z) <= truckBed.halfWidth;
}

export function poseRange(config: ArmConfig, joint: keyof Pose): [number,number] {
  switch(joint) {
    case 'boom': return [config.boom_min_deg,config.boom_max_deg];
    case 'stick': return [config.stick_min_deg,config.stick_max_deg];
    case 'bucket': return [config.bucket_min_deg,config.bucket_max_deg];
    case 'swing': return [-180,180];
  }
}

export function armPoints(config: ArmConfig, pose: Pose) {
  const forward = radians(pose.swing);
  const boom = radians(pose.boom);
  const stick = radians(pose.boom-pose.stick);
  const armBase = {x:excavatorPivot.x*Math.cos(forward),y:excavatorPivot.y,z:excavatorPivot.x*Math.sin(forward)};
  const advance = (point: Point, length: number, pitch: number): Point => ({
    x:point.x+length*Math.cos(pitch)*Math.cos(forward),
    y:point.y+length*Math.sin(pitch),
    z:point.z+length*Math.cos(pitch)*Math.sin(forward),
  });
  const elbow = advance(armBase,config.boom_length,boom);
  const wrist = advance(elbow,config.stick_length,stick);
  // Curling points the teeth down and then back toward the tracks.
  const hull: BucketHull = { origin: wrist, yaw: forward, pitch: radians(pose.boom-pose.stick+26-pose.bucket), profile: excavatorProfile, width: bucketWidth };
  return {base:armBase,elbow,wrist,hull,tip:bucketPoint(hull,1.08,-.10)};
}

export function moveExcavator(config: ArmConfig, previous: Pose, requested: Pose, exercise: Exercise, pile?: CuttableSoil) {
  const travel = Math.max(Math.abs(requested.boom-previous.boom)*4, Math.abs(requested.stick-previous.stick)*1.5,
    Math.abs(requested.bucket-previous.bucket)*.5, Math.abs(requested.swing-previous.swing)*4);
  const cutting = Math.abs(requested.swing-previous.swing) < .065
    && (requested.boom < previous.boom || requested.bucket > previous.bucket || requested.stick > previous.stick);
  return sweepBucket(previous,requested,Math.max(1,Math.ceil(travel)),interpolatePose,
    pose=>armPoints(config,pose).hull,pile,excavatorBucketVolume-exercise.bucket,cutting);
}

export function interpolatePose(from: Pose, to: Pose, fraction: number): Pose {
  return {
    boom: from.boom + (to.boom - from.boom) * fraction,
    stick: from.stick + (to.stick - from.stick) * fraction,
    bucket: from.bucket + (to.bucket - from.bucket) * fraction,
    swing: from.swing + (to.swing - from.swing) * fraction,
  };
}

export function checkBucket(config: ArmConfig, pose: Pose, exercise: Exercise) {
  if (exercise.delivered>=targetVolume) return 'Practice complete. Reset to start another shift.';
  const {tip,hull} = armPoints(config,pose);
  const collision=hardContact(hull);
  if(collision)return collision==='truck'?'The bucket is touching the truck. Raise it before swinging.':'The bucket is resting on the ground.';
  const target=exercise.bucket ? hopper : stockpile;
  if (exercise.bucket ? !insideTruckBed(tip.x, tip.z) : Math.hypot(tip.x-target.x,tip.z-target.z)>target.radius) {
    return exercise.bucket ? 'Swing the bucket over the truck bed.' : 'Reach the marked stockpile.';
  }
  if (exercise.bucket ? tip.y<truckBed.rim||tip.y>4.2 : tip.y<.01||tip.y>1.1) {
    return exercise.bucket ? 'Raise the bucket above the truck rim and keep it below 4.2 m.' : 'Lower the cutting edge into the stockpile.';
  }
  if (exercise.bucket ? pose.bucket>-12 : pose.bucket<0) {
    return exercise.bucket ? 'Uncurl the bucket before dumping.' : 'Curl the bucket into the scoop position.';
  }
  return null;
}

export function moveSoil(exercise: Exercise): Exercise {
  if (exercise.delivered>=targetVolume || !exercise.bucket) return exercise;
  return {bucket:0,delivered:exercise.delivered+exercise.bucket,cycles:exercise.cycles+1};
}
