import pack from '@/data/game-config/pack.json';
import {materials} from './game';

type SoilSettings = {
  swell?:number;
  compact_pressure?:number;
  pack_max_vibrated?:number;
  pack_max?:number;
};

export type RoadSoil = {
  slug:string;
  title:string;
  swell:number|null;
  pressurePa:number|null;
  packingCap:number|null;
  vibratedPackingCap:number|null;
};

const configurations:Record<string,{groups:{'soil physics':SoilSettings}}> = pack.materials;

export const roadSoils:RoadSoil[] = materials.filter(({slug})=>slug!=='roadmix').map(({slug,title})=>{
  const soil=configurations[slug]?.groups['soil physics'];
  return {
    slug,title,swell:soil?.swell??null,pressurePa:soil?.compact_pressure??null,
    packingCap:soil?.pack_max??null,vibratedPackingCap:soil?.pack_max_vibrated??null,
  };
});

export const rollerCompactionDepth=pack.machines['single-drum-roller'].groups.soil.compact_depth;
