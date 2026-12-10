import * as T from 'three';
import { hopper, insideTruckBed, truckBed } from '@/lib/tools/excavator-training';

function alphaTexture() {
  const side = 32;
  const colors = new Uint8Array(side * side * 4);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const dx = (x + .5) / side * 2 - 1, dy = (y + .5) / side * 2 - 1;
    const i = (y * side + x) * 4;
    colors[i] = colors[i + 1] = colors[i + 2] = 255;
    colors[i + 3] = Math.pow(Math.max(0, 1 - dx * dx - dy * dy), 2.6) * 255;
  }
  const texture = new T.DataTexture(colors, side, side);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createSoilEffects(scene: T.Scene, random: () => number) {
  const count = 144;
  const clods = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({
    color: 0xffffff, roughness: 1, flatShading: true,
  }), count);
  clods.frustumCulled = false;
  clods.instanceMatrix.setUsage(T.DynamicDrawUsage);
  clods.count = 0;
  scene.add(clods);

  const dirt = [0x67432c, 0xa36e45, 0xbb8857, 0x806245, 0xcf9f6b].map(color => new T.Color(color));
  const grains = Array.from({ length: count }, () => ({
    position: new T.Vector3(), velocity: new T.Vector3(),
    age: 0, size: 0, roll: 0, bed: false, resting: false, active: false,
  }));
  const dustTexture = alphaTexture();
  const dust = Array.from({ length: 16 }, () => {
    const sprite = new T.Sprite(new T.SpriteMaterial({
      map: dustTexture, transparent: true, depthWrite: false, opacity: 0, color: 0xd2a579,
    }));
    sprite.visible = false;
    scene.add(sprite);
    return { sprite, age: -1, drift: new T.Vector3() };
  });

  const stamp = new T.Object3D();
  const landedAt = new T.Vector3();
  let nextGrain = 0, nextDust = 0;
  let newLoad = 0;
  let bedImpact = 0;

  function puff(point: T.Vector3, intensity: number) {
    const cloud = dust[nextDust++ % dust.length];
    cloud.age = 0;
    cloud.sprite.visible = true;
    cloud.sprite.position.copy(point);
    cloud.sprite.position.y += .1;
    cloud.sprite.material.opacity = intensity;
    cloud.sprite.scale.setScalar(.26);
    cloud.drift.set(.26 + random() * .22, .28 + random() * .15, (random() - .5) * .31);
  }

  function emit(point: T.Vector3, count: number, unloading: boolean, speed: number, falling = unloading, launch?: { vx: number; vz: number }) {
    for (let i = 0; i < count; i++) {
      const grain = grains[nextGrain++ % grains.length];
      grain.age = 0;
      grain.active = true;
      grain.resting = false;
      grain.bed = false;
      grain.size = .026 + Math.pow(random(), 1.7) * .081;
      grain.roll = random() * 6.28;
      grain.position.copy(point);
      grain.position.x += (random() - .5) * .26;
      grain.position.z += (random() - .5) * .34;
      grain.velocity.set((random() - .5) * speed, falling ? -.35 - random() * .7 : .35 + random() * 1.5, (random() - .5) * speed);
      if (launch) {
        grain.velocity.x += launch.vx;
        grain.velocity.z += launch.vz;
      } else if (unloading) {
        grain.velocity.x += (hopper.x - point.x) * .68;
        grain.velocity.z += (hopper.z - point.z) * .68;
      }
    }
  }

  function advanceGrain(grain: typeof grains[number], step: number, bedFill: number, ground: (x: number, z: number) => number) {
    const { position, velocity, size } = grain;
    const previousHeight = position.y;
    velocity.y -= 9.81 * step;
    position.addScaledVector(velocity, step);
    const inBed = insideTruckBed(position.x, position.z);
    if (inBed && previousHeight >= truckBed.rim && position.y < truckBed.rim) grain.bed = true;
    if (grain.bed && position.y < truckBed.rim && !inBed) {
      const x = T.MathUtils.clamp(position.x, hopper.x - truckBed.halfLength + size, hopper.x + truckBed.halfLength - size);
      const z = T.MathUtils.clamp(position.z, hopper.z - truckBed.halfWidth + size, hopper.z + truckBed.halfWidth - size);
      if (x !== position.x) velocity.x *= -.27;
      if (z !== position.z) velocity.z *= -.27;
      position.x = x;
      position.z = z;
    }
    const floor = (grain.bed ? truckBed.floor + bedFill * .22 : ground(position.x, position.z)) + size;
    if (position.y > floor) return;
    position.y = floor;
    if (grain.bed && velocity.y < -1.15 && newLoad === 0) {
      newLoad = Math.min(1, Math.abs(velocity.y) / 8);
      landedAt.copy(position);
      puff(landedAt, .28);
    }
    velocity.y *= -.20;
    velocity.x *= .61;
    velocity.z *= .61;
    grain.resting = velocity.lengthSq() < .12;
  }

  return {
    emit, puff,
    reset() {
      nextGrain = nextDust = 0;
      bedImpact = newLoad = 0;
      clods.count = 0;
      for (const grain of grains) grain.active = false;
      for (const cloud of dust) {
        cloud.age = -1;
        cloud.sprite.visible = false;
      }
    },
    update(dt: number, bedFill: number, ground: (x: number, z: number) => number) {
      newLoad = 0;
      bedImpact *= Math.exp(-11 * dt);
      let visible = 0, active = false;
      const steps = Math.max(1, Math.ceil(dt * 120));
      for (const grain of grains) {
        if (!grain.active) continue;
        grain.age += dt;
        if (!grain.resting) {
          for (let i = 0; i < steps && !grain.resting; i++) advanceGrain(grain, dt / steps, bedFill, ground);
        }
        if (grain.age > (grain.bed ? 1.25 : 3.4)) {
          grain.active = false;
          continue;
        }
        const { size, position, roll } = grain;
        const fade = grain.bed ? Math.min(1, (1.25 - grain.age) * 5) : 1;
        stamp.position.copy(position);
        stamp.rotation.set(roll + (grain.resting ? 1 : grain.age * 7), roll, roll * .78);
        stamp.scale.set(size * fade, size * fade * .78, size * fade * 1.18);
        stamp.updateMatrix();
        clods.setMatrixAt(visible, stamp.matrix);
        clods.setColorAt(visible++, dirt[Math.floor(roll * dirt.length / 6.28)]);
        active = true;
      }
      clods.count = visible;
      if (visible) {
        clods.instanceMatrix.needsUpdate = true;
        clods.instanceColor!.needsUpdate = true;
      }
      for (const cloud of dust) {
        if (cloud.age < 0) continue;
        cloud.age += dt;
        if (cloud.age > 1.45) {
          cloud.age = -1;
          cloud.sprite.visible = false;
          continue;
        }
        cloud.sprite.position.addScaledVector(cloud.drift, dt);
        cloud.sprite.scale.setScalar(.28 + cloud.age * .91);
        cloud.sprite.material.opacity *= Math.exp(-3.1 * dt);
        active = true;
      }
      bedImpact = Math.max(bedImpact, newLoad);
      return { active, bedImpact };
    },
  };
}
