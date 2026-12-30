import configuration from '@/data/wiki/paint.json';
export const {palette,fees,sprayColors}=configuration;
export const panels:Record<string,Record<string,string>>={...configuration.machines,'dirt-bike':{body:'#d6261f',guards:'#f5c417',frame:'#384240'}};
