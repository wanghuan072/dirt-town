import { steam } from '@/config/site';
import { machines, attachments, materials, guides } from './game';
import type { Article } from '@/types/content';
import { legal } from './legal';
import achievements from '@/data/wiki/achievements.json';

export const tools = [
  ['excavator-trainer','Excavator Trainer','Operate a 3D excavator and practice digging, swinging and loading a haul truck.','🚜',null,'Practice'],
  ['wheel-loader-trainer','Dirt Town Wheel Loader Trainer','Drive an articulated 3D wheel loader, scoop soil and load a haul truck with keyboard or touch controls.','🚜',null,'Practice'],
  ['paint-customizer','Paint Customizer','Rotate seven Dirt Town machines in 3D, paint individual panels and estimate repaint costs.','🎨','paint','Customization'],
  ['grade-calculator','Road & Earthworks Planner','Calculate a single slope and stake elevations, or estimate cut and fill along a route.','🧮','grade','Engineering'],
  ['attachment-finder','Attachment Finder','Match attachments to your machines, find map placements and build a shop list.','🔧','attachment','Equipment & Controls'],
  ['progression-planner','Progression Planner','Track missions and work out the remaining budget for equipment.','📋','planner','Planning & Economy'],
  ['profit-calculator','Profit Calculator','Estimate Valley haul income, payload and trips using the launch material rates.','🪙',null,'Planning & Economy'],
  ['machine-comparison','Machine Comparison','Compare power, weight, shop prices and available attachments for up to three machines.','⚖️',null,'Equipment & Controls'],
].map(([slug,title,description,icon,art,group])=>({path:'/tools/'+slug,title:title!,description:description!,icon:icon!,art,group:group!,type:'WebApplication' as const}));

const featuredToolPaths = ['/tools/excavator-trainer','/tools/wheel-loader-trainer','/tools/paint-customizer','/tools/grade-calculator','/tools/attachment-finder'];
export const featuredTools = tools.filter(tool=>featuredToolPaths.includes(tool.path));

export const wiki: Article[] = [
  {path:'/wiki/attachments', title:'Attachments', description:`${attachments.length} attachments with machine fit and prices`,icon:'🔧'},
  {path:'/wiki/materials', title:'Materials', description:`${materials.length} materials with bulk density and sell value per tonne`,icon:'🪨'},
  {path:'/wiki/achievements',title:'Achievements',description:`${achievements.filter(([name])=>name!=='Motocross').length} unlockable Steam achievements and 1 legacy entry`,icon:'🏆',source:'https://steamcommunity.com/achievements/5275590',related:['/interactive-map#valley','/guides/complete-beginners-guide']},
];
const media:Article = {
  path:'/media',title:'Dirt Town Gameplay Videos & Screenshots',
  description:'Watch Dirt Town’s Early Access trailer and Demo footage, or browse the developer’s screenshots on Steam.',
  source:steam,related:['/machines','/wiki/attachments','/interactive-map'],
};
export const lists: Article[] = [
  {path:'/machines',title:'Dirt Town Machines',description:'Find the machine you need, check where it starts and see which tools fit before you buy.', icon:'🚜'},
  {path:'/wiki',title:'Dirt Town Wiki',description:'Pick the right bucket, check what a load of ore is worth, or see what a Steam achievement requires.', icon:'📚'},
  {path:'/interactive-map',title:'Dirt Town Interactive Map',description:'Find machines, attachments and mission sites on Valley and Flower Hill. Measure a run before you drive it.', icon:'📍'},
  {path:'/missions',title:'Dirt Town Missions',description:'Check the route, equipment, objective and payout for each job on Flower Hill and Valley.', icon:'🚩'},
  {path:'/guides',title:'Dirt Town Guides',description:'Start on Flower Hill, recover the Valley excavator, set up Workshop mods or check the winter Playtest.', icon:'📖'},
  {path:'/tools',title:'Dirt Town Tools',description:'Practise on an excavator or wheel loader, plan a road, find a bucket that fits, or price a paint job.', icon:'🛠️'},
  {path:'/updates',title:'Dirt Town Updates',description:'See what each patch changes for your Demo or Early Access save.', icon:'📣'},
].map(entry=>({...entry,type:'CollectionPage'}));

export const entries: Article[] = [
  ...machines.map(x=>({...x,path:'/machines/'+x.slug,icon:'🚜',type:'Article' as const})),
  ...attachments.map(x=>({...x,path:'/wiki/attachments/'+x.slug,icon:'🔧',type:'Article' as const})),
  ...materials.map(x=>({...x,path:'/wiki/materials/'+x.slug,icon:'🪨',type:'Article' as const})),
  ...guides.map(x=>({...x,path:'/guides/'+x.slug,icon:'📖',sections:x.sections as [string,string][],type:'Article' as const})),
];
export const pages: Article[] = [...lists,...wiki,...entries,...tools,...legal,media];
export const byPath = (path: string) => pages.find(entry=>entry.path===path);
export const childrenOf = (path: string) => pages.filter(entry=>entry.path.slice(0,entry.path.lastIndexOf('/'))===path);
