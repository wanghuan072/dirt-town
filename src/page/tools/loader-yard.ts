import * as T from 'three';
import { loaderBucket, loaderBucketVolume, loaderTargetVolume, type LoaderConfig, type LoaderPose, type LoaderStockpile } from '@/lib/tools/loader-training';
import { createMaterialYard, material, soilMound } from './training-yard';
import { makePracticeLoader } from './paint-machines';
import type { PaintGeometry } from '@/lib/data/paint-geometry';
import { panels } from '@/lib/data/paint';

export function createLoaderYard(config: LoaderConfig, stockpile:LoaderStockpile, geometry:PaintGeometry['loader']) {
  return createMaterialYard<LoaderPose>((scene) => {
    const model=makePracticeLoader({
      ...geometry,arm:config.arm.length,wheels:{...geometry.wheels,...config.wheels},
      bucket:{...geometry.bucket,...config.bucket},
    },panels['large-wheel-loader']);
    scene.add(model.root);
    const bucket=model.bucket;
    const soil = soilMound(bucket,.43,0,.69,.53);
    soil.position.y = .29;
    const loose = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), material(0xffffff), 32);
    loose.frustumCulled = false;
    loose.instanceMatrix.setUsage(T.DynamicDrawUsage);
    bucket.add(loose);
    const clods = Array.from({ length: 32 }, (_, index) => {
      const angle = index * 2.3999632;
      const distance = Math.sqrt((index + .5) / 32);
      const color = new T.Color([0xa1734a, 0x7e532f, 0xb88b59, 0x966242][index % 4]);
      loose.setColorAt(index, color);
      return { x: Math.cos(angle) * distance, z: Math.sin(angle) * distance, distance, angle };
    });
    const stone = new T.Object3D();
    const tip = new T.Vector3();
    return {
      tip,
      update(pose: LoaderPose, load: number) {
        const points = loaderBucket(config,pose);
        model.move(pose.x,pose.z,pose.heading-T.MathUtils.degToRad(pose.steer*.5),points.bearing,
          T.MathUtils.degToRad(pose.lift),points.hull.pitch,pose.travel);
        soil.visible = load>.012;
        const fill = Math.cbrt(Math.min(1, Math.max(0, load)));
        const shift = T.MathUtils.clamp(-pose.tilt * .0035, -.12, .16);
        soil.position.set(.19 + fill * .28 + shift, .06 + fill * .19, 0);
        soil.scale.set(.47 + fill * .56, Math.max(.035, load * .77), .50 + fill * .93);
        loose.count = soil.visible ? Math.ceil(clods.length * load) : 0;
        for (let i = 0; i < loose.count; i++) {
          const clod = clods[i];
          stone.position.set(soil.position.x + clod.x * (.27 + .25 * fill),
            soil.position.y + (1 - clod.distance) * load * .22 + .06,
            clod.z * (.28 + .60 * fill));
          stone.rotation.set(clod.angle, clod.angle * .77, clod.angle * .42);
          stone.scale.set(.056 + (i % 5) * .018, .05 + (i % 4) * .017, .065 + (i % 7) * .012);
          stone.updateMatrix();
          loose.setMatrixAt(i, stone.matrix);
        }
        loose.instanceMatrix.needsUpdate = loose.count > 0;
        tip.copy(points);
      },
    };
  }, loaderBucketVolume, loaderTargetVolume, stockpile);
}
