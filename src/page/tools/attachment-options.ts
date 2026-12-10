import pack from '@/data/game-config/pack.json';
import {attachments, fitsMachine, machines, regions} from '@/lib/data/game';
import {equipmentImage} from '@/lib/data/equipment-images';

const placements:Record<string,string> = {
  'breaker':'breaker', 'rock-claw':'rock_claw', 'tiltrotator':'tiltrotator',
  'planing-bucket':'planing_bucket', 'digging-bucket':'bucket', 'large-loader-bucket':'large_bucket',
};
const included = new Set(['digging-bucket','large-loader-bucket','blade','winch']);
export const isStandardAttachment = (slug:string)=>included.has(slug);
const playableMachines=machines.filter(machine=>machine.available!==false);
const otherImages:Record<string,string>={
  blade:'/images/wiki/dozer-blade-panel.png',
  winch:'/images/wiki/attachments/winch.webp',
};

export const attachmentOptions=attachments.filter(item=>item.available!==false).map(item=>{
  const path='/wiki/attachments/'+item.slug;
  const sites=Object.entries(pack.sites).flatMap(([slug,site])=>{
    const id=placements[item.slug];
    const record=site.spawnRecords.find(point=>point.id===id)
      ??site.placementRecords.find(point=>point.kind==='attachment'&&point.id===id);
    if(!record)return [];
    return [{slug,title:regions.find(region=>region.slug===slug)?.title??slug,x:record.x,z:record.z}];
  });
  return {
    slug:item.slug,title:item.title,description:item.description,type:item.type,price:item.price,
    fits:playableMachines.filter(machine=>fitsMachine(item,machine.slug)).map(({slug,title})=>({slug,title})),
    sites,included:isStandardAttachment(item.slug),path,image:equipmentImage(path)??otherImages[item.slug],
  };
});

export type AttachmentOption = (typeof attachmentOptions)[number];
