export const missionStills: Record<string, readonly [string, string]> = {
  'sand-haul-and-more': ['sand-haul', 'Flower Hill sand deposit during the opening tour'],
  ore: ['ore', 'A hauler tips ore into the Valley load-out hopper'],
  'rescue-the-excavator': ['valley-excavator-rescue', 'Two crawler dozers tow the excavator out of the swamp'],
  quartz: ['quartz', 'A broken quartz pillar after blasting'],
  swamp: ['swamp', 'The eastern quartz pillar in the Valley drainage basin'],
  'the-gap': ['valley-gap', 'The canyon crossing during the Valley opening tour'],
  crusher: ['crusher', 'Crusher and haul truck processing rock on Valley'],
  'up-the-hill-part-2': ['hill', 'Moving the Valley boulder uphill'],
  'sand-beach': ['valley-jobs', 'Valley’s in-game job sheet and paper map'],
};

export const guideStills: Record<string, Record<number, readonly [string, string]>> = {
  'winter-update': {1:['valley-gap','Valley in Early Access before winter testing. This is the public game, without snow.']},
  'mods-and-workshop': {1:['crusher','Stock crushing equipment on Valley before adding Workshop vehicles']},
  'flower-hill-demo': {
    1: ['sand-haul', 'The sand deposit at the far end of Flower Hill'],
    2: ['hidden-truck', 'The pickup’s hiding place on the Flower Hill ridge'],
    3: ['river-jump', 'A prepared approach ramp at the Flower Hill river crossing'],
    4: ['boulder', 'The boulder at the top of the Flower Hill objective slope'],
  },
  'complete-beginners-guide': {
    1: ['valley-jobs', 'Paper map and job sheet on Valley'],
    3: ['valley-excavator-rescue', 'Dozers recovering the excavator from Valley’s swamp'],
    4: ['ore', 'A truck unloading ore at the track feeder'],
    5: ['crusher', 'Valley equipment handling rock and crushed aggregate'],
  },
};
