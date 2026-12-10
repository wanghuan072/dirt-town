import machineData from '@/data/machines/machines.json';
import attachmentData from '@/data/wiki/attachments.json';
import materialData from '@/data/wiki/materials.json';
import missionData from '@/data/missions/missions.json';
import guideData from '@/data/guides/guides.json';
import updateData from '@/data/updates/updates.json';
import regionData from '@/data/maps/sites.json';
import machineDetails from '@/data/machines/details.json';
import attachmentDetails from '@/data/wiki/attachment-details.json';
import attachmentConfigurations from '@/data/wiki/attachment-configurations.json';
import materialProperties from '@/data/wiki/material-properties.json';
import missionObjectives from '@/data/missions/objectives.json';
import type { Attachment, DetailRow, Machine, Material, Region } from '@/types/content';

const machineReference: Record<string,{speed:number|null;acquisition:string;specs:string[][]}> = machineDetails;
const attachmentReference: Record<string,{source:string;specs:string[][];note?:string}> = attachmentDetails;
const detailRows = (rows: string[][]): DetailRow[] => rows.filter(row=>row.length===2).map(([label,value])=>[label,value]);
const soils: Record<string,number[]> = materialProperties;
const objectives: Record<string,string[][]> = missionObjectives;

export const machines: Machine[] = machineData.map(entry=>{
  const {speed,acquisition,specs}=machineReference[entry.slug];
  return {...entry,speed,acquisition,specs:detailRows(specs),...(entry.slug==='forward-station'?{sites:['Flower Hill','Valley']}:{})};
});
export const attachments: Attachment[] = [...attachmentData,...attachmentConfigurations].map(entry=>{
  const {source,note,specs}=attachmentReference[entry.slug];
  return {...entry,source,note,specs:detailRows(specs)};
});
export const fitsMachine = (item: Attachment, slug: string) => item.fit?.includes(slug) ?? item.machine===slug;
export const materials: Material[] = materialData.map(entry=>{
  const [angle,swell,bearing,resistance]=soils[entry.slug];
  const specs: DetailRow[]=[['Dry angle of repose',angle+'°'],['Swell',swell+'%'],['Bearing parameter',bearing.toLocaleString('en-US')+' kPa'],['Cut resistance',resistance.toLocaleString('en-US')+' kPa']];
  return {...entry,specs};
});
export const missions = missionData.map(entry=>({...entry,objectives:objectives[entry.slug]}));
export const guides = guideData;
export const updates = updateData;
export const regions = regionData as Region[];
export const number = (value: number | null, unit = '') =>
  value === null ? 'Unverified' : value.toLocaleString('en-US') + (unit ? ' ' + unit : '');
