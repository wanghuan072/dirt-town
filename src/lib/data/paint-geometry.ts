import pack from '@/data/game-config/pack.json';

const { excavator, 'crawler-dozer': dozer, 'large-wheel-loader': loader,
  'articulated-hauler': hauler, 'single-drum-roller': roller, 'pickup-truck': pickup } = pack.machines;
const ex = excavator.groups, dz = dozer.groups, ld = loader.groups;
const ha = hauler.groups, ro = roller.groups, pu = pickup.groups;

const bike=pack.machines['dirt-bike'].groups;
export const paintGeometry = {
  bike:{base:bike.dirtbike.wheelbase,radius:bike.wheels.radius,width:bike.wheels.width},
  excavator: {
    house: ex.body.house_half, tracks: ex.tracks, wheels: ex.wheels,
    boom: ex.arm.boom_length, stick: ex.arm.stick_length, thumb: ex.arm.thumb_length,
    bucket: ex.bucket,
  },
  dozer: { body: dz.body.base_half, tracks: dz.tracks, wheels: dz.wheels, blade: dz.blade },
  loader: { front: ld.body.front_half, rear: ld.body.rear_half, wheels: ld.wheels, arm: ld.arm.length, bucket: ld.bucket },
  hauler: { front: ha.body.front_half, rear: ha.body.rear_half, cab: ha.body.cab_half, wheels: ha.wheels, bed: ha.bed },
  roller: { front: ro.body.front_half, rear: ro.body.rear_half, wheels: ro.wheels, drum: ro.drum },
  pickup: { chassis: pu.body.chassis_half, cab: pu.body.cab_half, hood: pu.body.hood_half, wheels: pu.wheels },
};

export type PaintGeometry = typeof paintGeometry;
