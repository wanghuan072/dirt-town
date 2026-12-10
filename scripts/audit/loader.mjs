import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

const hook = registerHooks({
  resolve(specifier, context, next) {
    return next(['./excavator-training','./yard-collision'].includes(specifier) ? specifier+'.ts' : specifier, context);
  },
});
const loader = await import('../../src/lib/tools/loader-training.ts');
const excavator = await import('../../src/lib/tools/excavator-training.ts');
const yard = await import('../../src/lib/tools/yard-collision.ts');
hook.deregister();
const machines = JSON.parse(readFileSync(new URL('../../src/data/game-config/pack.json', import.meta.url), 'utf8')).machines;

const arm = machines.excavator.groups.arm;
const digPile = yard.createCuttableSoil('excavator');
const digVolume = digPile.volume;
let excavatorPose = excavator.startPose, excavatorLoad = excavator.emptyExercise;

function moveArm(input) {
  const result = excavator.moveExcavator(arm, excavatorPose, {...excavatorPose,...input}, excavatorLoad, digPile);
  excavatorPose = result.pose;
  excavatorLoad = {...excavatorLoad,bucket:Math.min(excavator.excavatorBucketVolume,excavatorLoad.bucket+result.removed)};
  const { hull } = excavator.armPoints(arm,excavatorPose);
  assert.equal(yard.hardContact(hull),null);
  assert.equal(digPile.clearance(hull,0,false),0);
  return result.contact;
}
moveArm({swing:-90});
assert.equal(moveArm({boom:-45}),'ground');
moveArm({boom:28});
moveArm({swing:0});
moveArm({boom:16});
moveArm({stick:62});
assert.equal(moveArm({bucket:18}),'soil');
assert(excavatorLoad.bucket>=.749 && Math.abs(digVolume-digPile.volume-excavatorLoad.bucket)<.001);
const open = excavator.armPoints(arm,{boom:30,stick:70,bucket:0,swing:0});
const curled = excavator.armPoints(arm,{boom:30,stick:70,bucket:110,swing:0});
assert(curled.tip.x < curled.wrist.x && open.tip.x > open.wrist.x);
moveArm({boom:32});
moveArm({stick:71});
moveArm({swing:90});
assert.equal(moveArm({boom:0}),'truck');
moveArm({boom:32});
moveArm({bucket:-25});
assert.equal(excavator.checkBucket(arm,excavatorPose,excavatorLoad),null);
assert(excavator.moveSoil(excavatorLoad).delivered >= .749);

const config = machines['large-wheel-loader'].groups;
const loaderPile = loader.createLoaderStockpile();
const initialVolume = loaderPile.volume;
let pose = loader.initialLoaderPose, work = loader.initialLoaderWork;
function drive(seconds,input) {
  let contact;
  for(let n=0;n<Math.round(seconds*120);n++){
    const result = loader.advanceLoader(config,pose,{...loader.neutralLoaderInput,...input},work.exercise.bucket,1/120,work.resistance,loaderPile);
    pose=result.pose;
    work=loader.workLoaderSoil(config,pose,work,loaderPile,1/120,result.removed);
    const {hull}=loader.loaderBucket(config,pose);
    assert.equal(yard.hardContact(hull),null);
    assert.equal(loaderPile.clearance(hull,0,false),0);
    contact=result.contact??contact;
  }
  return contact;
}
assert.equal(drive(.9,{lift:-1}),'ground');
pose=loader.initialLoaderPose;
drive(.65,{throttle:1});
const firstCut=work.exercise.bucket;
assert(firstCut>.15 && firstCut<loader.loaderBucketVolume);
drive(.52,{throttle:1,tilt:1});
assert(work.exercise.bucket>firstCut);
assert(Math.abs(initialVolume-loaderPile.volume-work.exercise.bucket)<.001);
drive(.65,{brake:true,steer:-1});
drive(3.1,{throttle:-1,steer:-1,lift:1});
drive(.55,{brake:true});
drive(2.55,{throttle:1});
drive(.35,{brake:true});
assert.equal(drive(3,{brake:true,lift:-1}),'truck');
drive(1.8,{brake:true,lift:1});
drive(1.06,{brake:true,tilt:-1});
assert(loader.canLoadTruck(config,pose));
const unloading=work.exercise.delivered;
assert(unloading>0 && work.exercise.bucket>0);
drive(3,{brake:true});
assert.equal(work.exercise.bucket,0);
assert.equal(work.exercise.cycles,1);
assert(work.exercise.delivered>firstCut);
assert.equal(work.spilled,0);

loaderPile.reset();
pose=loader.initialLoaderPose;
work=loader.initialLoaderWork;
drive(1.75,{throttle:1});
drive(.5,{brake:true});
const deepX=pose.x;
drive(1,{throttle:-1,lift:1});
assert(pose.x<deepX-.4,'A loaded bucket can lift and reverse out of its cut');

const section={profile:loader.loaderProfile(config.bucket.lip_z),width:config.bucket.half_width*2,yaw:0,pitch:0};
const near={...section,origin:{x:0,y:1.16,z:5}},far={...section,origin:{x:0,y:1.16,z:12}};
assert.equal(yard.hardContact(near),null);
assert.equal(yard.hardContact(far),null);
const crossed=yard.sweepBucket(near,far,100,(a,b,t)=>({...a,origin:{...a.origin,z:a.origin.z+t*(b.origin.z-a.origin.z)}}),a=>a);
assert.equal(crossed.contact,'truck');
assert.equal(yard.hardContact(crossed.pose),null);
assert(crossed.pose.origin.z<yard.hopper.z);
console.log('Verified both bucket hulls, ground and truck contact, swept wall crossing, soil removal, retreat, curl direction and unloading.');
