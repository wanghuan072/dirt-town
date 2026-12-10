export type Point = { x: number; y: number; z: number };
export type Profile = readonly (readonly [number, number])[];
export type BucketHull = { origin: Point; yaw: number; pitch: number; width: number; profile: Profile };
export type Contact = 'ground' | 'truck' | 'soil';

export const stockpile = { x: 9.2, z: 0, radius: 1.45 };
export const hopper = { x: 0, z: 8.55, radius: 1.45 };
export const truckBed = { halfLength: 1.40, halfWidth: 1.05, floor: 1.045, rim: 1.48 };
export const truckParts = [
  [0,.96,0,3.1,.17,2.45],
  [0,1.24,-1.14,3.18,.5,.14],
  [0,1.24,1.14,3.18,.5,.14],
  [-1.49,1.31,0,.16,.65,2.36],
  [1.49,1.20,0,.14,.44,2.36],
  [-3.12,1.25,0,1.65,1.18,1.72],
  [-.75,.58,0,5.5,.34,1.65],
] as const;

export function terrainHeight(x: number, z: number) {
  const edge = Math.max(0, Math.hypot(x - 3, z - 3) - 11);
  const ridge = 1.7 + 1.45 * Math.sin(x * .13 + z * .09) + Math.cos(z * .21 - x * .07);
  return Math.min(1, edge / 17) * ridge + Math.min(1, edge / 7) * .9 * Math.sin(x * .32) * Math.cos(z * .25) - .05;
}

// The terrain mesh uses a regular 1.2 m grid. Interpolate the same triangles for contact.
export function groundSurface(x: number, z: number) {
  const step = 1.2;
  const x0 = Math.floor((x + 75) / step) * step - 75, z0 = Math.floor((z + 75) / step) * step - 75;
  const u = (x - x0) / step, v = (z - z0) / step;
  const topRight = terrainHeight(x0 + step, z0), bottomLeft = terrainHeight(x0, z0 + step);
  if (u + v <= 1) return (1 - u - v) * terrainHeight(x0, z0) + u * topRight + v * bottomLeft;
  return (u + v - 1) * terrainHeight(x0 + step, z0 + step) + (1 - v) * topRight + (1 - u) * bottomLeft;
}

export function bucketPoint(hull: BucketHull, x: number, y: number, z = 0): Point {
  const co = Math.cos(hull.yaw), si = Math.sin(hull.yaw);
  const along = x * Math.cos(hull.pitch) - y * Math.sin(hull.pitch);
  return { x: hull.origin.x + along * co - z * si, y: hull.origin.y + x * Math.sin(hull.pitch) + y * Math.cos(hull.pitch),
    z: hull.origin.z + along * si + z * co };
}

const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: Point, b: Point): Point => ({ x: a.y*b.z - a.z*b.y, y: a.z*b.x - a.x*b.z, z: a.x*b.y - a.y*b.x });
const axes: Point[] = [{ x:1,y:0,z:0 }, { x:0,y:1,z:0 }, { x:0,y:0,z:1 }];

export function bucketGeometry(hull: BucketHull) {
  const center = hull.profile.map(([x,y]) => bucketPoint(hull,x,y));
  const lateral = { x: -Math.sin(hull.yaw), y: 0, z: Math.cos(hull.yaw) };
  const halfWidth = hull.width / 2;
  const points = center.flatMap(point => [-halfWidth,halfWidth].map(side => ({
    x: point.x + lateral.x * side, y: point.y, z: point.z + lateral.z * side,
  })));
  const edges = center.map((point, i) => {
    const next = center[(i+1) % center.length];
    return { x: next.x-point.x, y: next.y-point.y, z: next.z-point.z };
  });
  return { center, lateral, halfWidth, points, edges,
    minX: Math.min(...points.map(p=>p.x)), maxX: Math.max(...points.map(p=>p.x)),
    minZ: Math.min(...points.map(p=>p.z)), maxZ: Math.max(...points.map(p=>p.z)) };
}

export function bucketGroundClearance(hull: BucketHull) {
  const { center, lateral, halfWidth, edges } = bucketGeometry(hull);
  let clearance = Infinity;
  for (const [i, edge] of edges.entries()) {
    const steps = Math.max(1, Math.ceil(Math.hypot(edge.x,edge.y,edge.z) / .18));
    const p = center[i];
    for (let k=0; k<=steps; k++) for (const side of [-halfWidth,-halfWidth*.5,0,halfWidth*.5,halfWidth]) {
      const x = p.x + edge.x*k/steps + lateral.x*side, z = p.z + edge.z*k/steps + lateral.z*side;
      clearance = Math.min(clearance, p.y + edge.y*k/steps - groundSurface(x,z) - .012);
    }
  }
  return clearance;
}

export function bucketHitsTruck(hull: BucketHull) {
  const { points, edges, lateral, minX, maxX, minZ, maxZ } = bucketGeometry(hull);
  if (minX > 1.65 || maxX < -4.01 || minZ > hopper.z+1.27 || maxZ < hopper.z-1.27) return false;
  // Separating axes for the convex bucket prism and the individual steel panels.
  const directions = [...axes, lateral, ...edges.map(edge=>cross(edge,lateral)),
    ...[...edges,lateral].flatMap(edge=>axes.map(axis=>cross(edge,axis)))];
  const intervals = directions.filter(axis=>dot(axis,axis) > 1e-9).map(axis=>{
    const values=points.map(point=>dot(point,axis));
    return { axis, min: Math.min(...values), max: Math.max(...values) };
  });
  return truckParts.some(([x,y,z,w,h,d])=>intervals.every(({axis,min,max})=>{
    const center = x*axis.x + y*axis.y + (hopper.z+z)*axis.z;
    const radius = (.009+w/2)*Math.abs(axis.x) + (.009+h/2)*Math.abs(axis.y) + (.009+d/2)*Math.abs(axis.z);
    return min < center + radius && max > center - radius;
  }));
}

export function hardContact(hull: BucketHull): Contact | null {
  if (bucketGroundClearance(hull) < 0) return 'ground';
  return bucketHitsTruck(hull) ? 'truck' : null;
}

export function createCuttableSoil(machine: 'excavator' | 'loader') {
  const spacing = .12, size = 43, radius = spacing*(size-1)/2;
  const minX = stockpile.x-radius, minZ = stockpile.z-radius;
  const values = new Float32Array(size*size), original = new Float32Array(values.length);
  let revision = 0, removed = 0;
  for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
    const x = minX+i*spacing-stockpile.x, z = minZ+j*spacing-stockpile.z;
    const edge = machine === 'loader' ? Math.hypot((x-.13)/2.45,z/2.14) : Math.hypot((x-.14)/1.83,z/1.65);
    original[j*size+i] = Math.max(0,1-edge)**.93 * (machine==='loader'?1.57:1.38)
      * (1+.07*Math.sin(x*4.8+z*2.5)+.031*Math.cos(z*11-x*8));
  }
  values.set(original);

  function heightAt(x: number, z: number) {
    const u=(x-minX)/spacing,v=(z-minZ)/spacing, i=Math.floor(u),j=Math.floor(v);
    if(i<0||j<0||i>=size-1||j>=size-1)return 0;
    const a=values[j*size+i],b=values[j*size+i+1],c=values[(j+1)*size+i],d=values[(j+1)*size+i+1];
    const tx=u-i,tz=v-j;
    return tx+tz<=1 ? a*(1-tx-tz)+b*tx+c*tz : b*(1-tz)+c*(1-tx)+d*(tx+tz-1);
  }

  function clearance(hull: BucketHull, capacity: number, cutting: boolean) {
    const { center,lateral,halfWidth,minX: left,maxX:right,minZ:top,maxZ:bottom } = bucketGeometry(hull);
    const pad=spacing*.96;
    if(right<minX||left>minX+2*radius||bottom<minZ||top>minZ+2*radius)return 0;
    const co=lateral.z,si=-lateral.x;
    const section=center.map(point=>({x:(point.x-hull.origin.x)*co+(point.z-hull.origin.z)*si,y:point.y}));
    const lo=Math.min(...section.map(p=>p.x)),hi=Math.max(...section.map(p=>p.x));
    const changes: { index:number; height:number }[]=[];
    let taken=0;
    for(let j=Math.max(0,Math.ceil((top-pad-minZ)/spacing));j<=Math.min(size-1,Math.floor((bottom+pad-minZ)/spacing));j++) {
      for(let i=Math.max(0,Math.ceil((left-pad-minX)/spacing));i<=Math.min(size-1,Math.floor((right+pad-minX)/spacing));i++){
        const index=j*size+i;
        if(values[index]===0)continue;
        const worldX=minX+i*spacing,worldZ=minZ+j*spacing,dx=worldX-hull.origin.x,dz=worldZ-hull.origin.z;
        if(Math.abs(-dx*si+dz*co)>halfWidth+pad)continue;
        const along=dx*co+dz*si;
        if(along<lo-pad||along>hi+pad)continue;
        const from=Math.max(lo,along-pad),to=Math.min(hi,along+pad);
        let y=Infinity;
        for(let k=0;k<section.length;k++){
          const a=section[k],b=section[(k+1)%section.length],low=Math.max(from,Math.min(a.x,b.x)),high=Math.min(to,Math.max(a.x,b.x));
          if(low>high)continue;
          if(Math.abs(a.x-b.x)<1e-8)y=Math.min(y,a.y,b.y);
          else {
            const slope=(b.y-a.y)/(b.x-a.x);
            y=Math.min(y,a.y+(low-a.x)*slope,a.y+(high-a.x)*slope);
          }
        }
        const height=Math.max(0,y-.022);
        if(values[index]-height<.0015)continue;
        if(!cutting)return -1;
        taken+=(values[index]-height)*spacing**2;
        if(taken>capacity+1e-6)return -1;
        changes.push({index,height});
      }
    }
    if(changes.length){
      for(const {index,height} of changes)values[index]=height;
      removed+=taken;revision++;
    }
    return taken;
  }

  return { heightAt, clearance, get revision(){return revision;},get removed(){return removed;},
    get volume(){return values.reduce((total,h)=>total+h,0)*spacing**2;},
    reset(){values.set(original);removed=0;revision++;} };
}

export type CuttableSoil = ReturnType<typeof createCuttableSoil>;

export function sweepBucket<State>(previous: State, requested: State, steps: number,
  interpolate: (from: State, to: State, fraction: number) => State,
  makeHull: (state: State) => BucketHull, soil?: CuttableSoil, capacity = 0, cutting = false) {
  let accepted = previous, removed = 0, contact: Contact | null = null, last = 0;
  function attempt(fraction: number) {
    const next = interpolate(previous, requested, fraction);
    const hull = makeHull(next);
    const hit = hardContact(hull);
    if (hit) return hit;
    const amount = soil?.clearance(hull, Math.max(0, capacity-removed), cutting) ?? 0;
    if (amount < 0) return 'soil';
    accepted = next;
    removed += amount;
    return null;
  }
  for (let i = 1; i <= steps; i++) {
    const fraction = i / steps;
    contact = attempt(fraction);
    if (contact) {
      let blocked = fraction;
      for (let k = 0; k < 6; k++) {
        const mid = (last + blocked) / 2;
        if (attempt(mid)) blocked = mid;
        else last = mid;
      }
      break;
    }
    last = fraction;
  }
  return { pose: accepted, removed, contact };
}
