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
