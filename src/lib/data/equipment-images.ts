const files: Record<string, string> = {
  '/machines/articulated-hauler': 'hauler',
  '/machines/crawler-dozer': 'dozer',
  '/machines/dirt-bike': 'dirtbike',
  '/machines/excavator': 'excavator',
  '/machines/forward-station': 'forward_station',
  '/machines/hooklift-truck': 'hooklift',
  '/machines/large-wheel-loader': 'large_loader',
  '/machines/pickup-truck': 'truck',
  '/machines/screener': 'screener',
  '/machines/single-drum-roller': 'compactor',
  '/machines/track-feeder': 'feeder',
  '/machines/wheeled-crusher': 'wheeled_crusher',
  '/wiki/attachments/breaker': 'breaker',
  '/wiki/attachments/creek-pipe': 'pipe',
  '/wiki/attachments/digging-bucket': 'excavator_bucket',
  '/wiki/attachments/large-loader-bucket': 'large_bucket',
  '/wiki/attachments/loader-planing-bucket': 'loader_planing_bucket',
  '/wiki/attachments/loader-rock-bucket': 'loader_rock_bucket',
  '/wiki/attachments/planing-bucket': 'planing_bucket',
  '/wiki/attachments/rock-bucket': 'rock_bucket',
  '/wiki/attachments/rock-claw': 'rock_claw',
  '/wiki/attachments/tiltrotator': 'tiltrotator',
  '/wiki/attachments/tipper-body': 'tipper',
};

export function equipmentImage(path: string) {
  const file = files[path];
  return file ? '/images/equipment/' + file + '.jpg' : undefined;
}

const equipmentSubjects: Record<string, string> = {
  excavator:'yellow tracked Excavator with its dark boom curled in', dozer:'yellow Crawler Dozer facing forward with its wide blade',
  large_loader:'yellow Large Wheel Loader with a black bucket lowered in front', hauler:'yellow Articulated Hauler with an empty dump bed',
  compactor:'Single Drum Roller with an orange front drum', truck:'red Pickup Truck with an open rear deck',
  forward_station:'orange Forward Station trailer with a cable drum', hooklift:'white Hooklift Truck with an exposed chassis and lifting gear',
  dirtbike:'yellow Dirt Bike leaning with its front wheel angled', feeder:'Track Feeder with its long conveyor extended',
  screener:'yellow Screener with its conveyor raised', wheeled_crusher:'red Wheeled Crusher with its discharge conveyor raised',
  breaker:'red Excavator Breaker with a pointed steel tool', pipe:'black Creek Pipe with its open end visible',
  excavator_bucket:'dark Excavator Digging Bucket with teeth visible', large_bucket:'wide Large Loader Bucket with a toothed lip',
  loader_planing_bucket:'Loader Planing Bucket with a straight cutting edge', loader_rock_bucket:'Loader Rock Bucket with open bars and teeth',
  planing_bucket:'Excavator Planing Bucket with a straight cutting edge', rock_bucket:'dark Excavator Rock Bucket viewed from the side',
  rock_claw:'Excavator Rock Claw with open tines and a red mount', tiltrotator:'Tiltrotator mounted between the Excavator arm and a bucket',
  tipper:'red detachable Tipper Body viewed from above',
};

export function equipmentAlt(image: string) {
  const file = image.split('/').at(-1)?.split('.')[0] ?? '';
  return `Dirt Town ${equipmentSubjects[file]} on sandy ground`;
}

const galleries: Record<string, { heading: string; machines: string[] }> = {
  '/maps/valley': { heading: 'Equipment on Valley', machines: ['excavator', 'wheeled-crusher', 'track-feeder', 'hooklift-truck'] },
  '/maps/flower-hill': { heading: 'Equipment on Flower Hill', machines: ['large-wheel-loader', 'articulated-hauler', 'crawler-dozer', 'forward-station'] },
  '/maps/badlands': { heading: 'Badlands starting equipment', machines: ['pickup-truck', 'forward-station', 'dirt-bike'] },
  '/missions/rescue-the-excavator': { heading: 'Excavator recovery equipment', machines: ['excavator', 'crawler-dozer', 'large-wheel-loader', 'forward-station'] },
  '/missions/ore': { heading: 'Ore load-out equipment', machines: ['track-feeder', 'hooklift-truck'] },
  '/missions/crusher': { heading: 'Rock processing equipment', machines: ['wheeled-crusher'] },
  '/missions/sand-haul-and-more': { heading: 'Sand haul and jump equipment', machines: ['large-wheel-loader', 'pickup-truck'] },
  '/missions/the-gap': { heading: 'Jump vehicle', machines: ['pickup-truck'] },
};

export function equipmentGallery(path: string) {
  return galleries[path];
}
