import type { Article } from '@/types/content';
import { attachments, fitsMachine, machines, number } from '@/lib/data/game';

const pageCopy: Record<string, readonly [string, string]> = {
  '/': ['Dirt Town | Wiki, Map, Guides, Demo & Tools', 'Play the free Dirt Town Demo on Steam and check the separate Early Access price for your region. Find maps, beginner guides and 8 workshop tools.'],
  '/wiki': ['Dirt Town Wiki | Materials, Attachments & Achievements', 'Browse the Dirt Town Wiki for 18 materials, 26 attachments and Steam achievements. Check sell rates, machine fit and where to look for equipment.'],
  '/wiki/materials': ['Dirt Town Materials | Density, Sell Prices & Hauling', 'Compare 18 Dirt Town materials by bulk density and sale value per tonne. Find the Valley ore deposits and check which materials count toward jobs.'],
  '/wiki/attachments': ['Dirt Town Attachments | Prices, Locations & Machine Fit', 'Browse 26 Dirt Town attachments by compatible machine, shop price and site placement. Find the Excavator Breaker and check which fits are playable.'],
  '/wiki/achievements': ['Dirt Town Achievements | Steam Goals and How to Unlock', 'Check 17 unlockable Dirt Town Steam achievements, including Sand Sifter’s 100-tonne target. See which actions count and why Motocross is now legacy.'],
  '/machines': ['Dirt Town Machines | Specs, Prices & Attachments', 'Compare 16 Dirt Town machines by power, chassis mass, shop price and attachment fit. See which vehicles were placed on Valley or Flower Hill at launch.'],
  '/tools': ['Dirt Town Tools | Trainers, Calculators & Machine Planner', 'Open 8 Dirt Town tools to practice loading or digging, preview paint, calculate road grades, check equipment fit and plan a haul or purchase.'],
  '/tools/excavator-trainer': ['Dirt Town Excavator Trainer | 3D Digging and Loading', 'Practice with a 3D Dirt Town excavator. Move the boom and stick, fill the bucket, swing toward the haul truck and unload using keyboard or touch.'],
  '/tools/wheel-loader-trainer': ['Dirt Town Wheel Loader Trainer | 3D Loading Practice', 'Drive a 3D Dirt Town wheel loader in your browser. Practice articulated steering, scoop soil, then lift and tip the bucket into the haul truck.'],
  '/tools/paint-customizer': ['Dirt Town Paint Customizer | 3D Panel Colors and Cost', 'Preview paint on 7 Dirt Town machines in 3D. Rotate the model, save custom colors, compare panel schemes and check Detailing Shop fees.'],
  '/tools/grade-calculator': ['Dirt Town Road Planner | Grade, Stakes and Earthworks', 'Use the Dirt Town road planner to turn 2 elevations into a slope, or enter route stations to estimate cut, fill and material quantities along a road.'],
  '/tools/attachment-finder': ['Dirt Town Attachment Finder | Machine Fit and Prices', 'Find attachments that fit your Dirt Town machine. Check placed equipment and Forward Station prices, including the 30,000 Excavator Breaker.'],
  '/tools/progression-planner': ['Dirt Town Progression Planner | Missions and Budget', 'Plan Dirt Town jobs and purchases in one place. Check requirements such as the 40-tonne sand delivery, track finished jobs and estimate your budget.'],
  '/tools/profit-calculator': ['Dirt Town Profit Calculator | Money per Hour & Haul Income', 'Estimate Dirt Town haul income using your load and trip time. Compare rates such as Valley azurite at 600 per tonne and ironstone at 200 per tonne.'],
  '/tools/machine-comparison': ['Dirt Town Machine Comparison | Power, Mass and Prices', 'Compare up to 3 Dirt Town machines side by side. Check power, chassis mass, compatible attachments and listed shop prices before picking equipment.'],
  '/guides': ['Dirt Town Guides | Demo Walkthrough & Beginner Guide', 'Explore 4 Dirt Town guides covering the Flower Hill Demo, Valley rescue, Steam Workshop vehicle mods and the winter Playtest on Steam.'],
  '/guides/winter-update': ['Dirt Town Winter Update | Snow, Machines & Playtest','Check the Dirt Town winter Playtest on Steam, compare app 5584010 with Early Access and see what snow clearing footage confirms about the preview.'],
  '/guides/mods-and-workshop': ['Dirt Town Mods | Steam Workshop & Installation Guide','Install Dirt Town vehicle mods, join a co-op session and check which saves allow achievements. Learn how the 256 MB Workshop limit affects uploads.'],
  '/guides/flower-hill-demo': ['Dirt Town Demo Guide | Flower Hill Truck and River Jump', 'Finish all 4 Dirt Town Demo objectives on Flower Hill. Find the hidden pickup, build a river jump, deliver sand and push the boulder up the hill.'],
  '/guides/complete-beginners-guide': ['Dirt Town Early Access Guide | Controls and Valley Jobs', 'Start Dirt Town Early Access on Steam. Set your controls, recover the Valley excavator, meet the 50-tonne ore targets and learn how to join co-op.'],
  '/missions': ['Dirt Town Missions | Objectives, Payouts and Locations', 'Find Dirt Town mission requirements and payouts on 2 sites. Check the Flower Hill sand delivery, Valley excavator rescue and separate Ore targets.'],
  '/interactive-map': ['Dirt Town Map | Valley, Flower Hill & Badlands Locations', 'Explore 3 Dirt Town maps: use interactive equipment and mission pins on Valley and Flower Hill, and check the confirmed starting equipment for Badlands.'],
  '/updates': ['Dirt Town Updates | Early Access and Steam Demo Patches', 'Check Dirt Town Early Access and Demo patch notes, including the December 8 Demo reset, equipment changes and updates that affect a Steam save.'],
  '/media': ['Dirt Town Gameplay | Steam Videos and Game Screenshots', 'Watch the Dirt Town launch trailer and browse screenshots and Demo footage. Find footage of the 2 starting sites, Valley and Flower Hill.'],
  '/legal/privacy-policy': ['Dirt Town Privacy Policy | Browser Storage and Email', 'Read how Dirt-town.org handles local workshop settings, browser requests, third-party media links and email sent to the fan site’s support address.'],
  '/legal/terms-of-service': ['Dirt Town Terms of Service | Fan Site and Tool Use', 'Read the terms for Dirt-town.org guides, maps and tools, including how game updates affect estimates and what happens to settings saved locally.'],
  '/legal/copyright': ['Dirt Town Copyright | Game Assets and Rights Requests', 'Read how Dirt-town.org handles original site work and third-party game assets, and what to include when reporting a copyright or trademark concern.'],
  '/legal/about-us': ['About Dirt Town | Who Runs This Independent Fan Site', 'Learn who runs Dirt-town.org, what the fan site covers, and how information from different Dirt Town builds is identified in guides and equipment pages.'],
  '/legal/contact-us': ['Contact Dirt Town | Corrections and Fan Site Support', 'Contact Dirt-town.org to report a broken page, submit a gameplay correction or raise a rights concern. Find the support email and what to include.'],
};

const materialAngles: Record<string, string> = {
  azurite:'Valley Deposit, Density and Sell Price', quartz:'Valley Pillars, Density and Sell Price',
  ironstone:'Valley Location and Sell Price', 'northeast-ironstone':'Location and Sell Price',
  gravel:'Density, Sell Price and Crusher Output', sand:'Flower Hill Location and Sell Price',
  roadmix:'Road Layer Density, Swell and Sell Price', dirt:'Bulk Density, Digging Swell and Sell Price',
  clay:'Bulk Density, Cutting Swell and Sell Price', asphalt:'Road Surface Density and Sell Price',
  ice:'Bulk Density, Surface Specs and Sell Price', snow:'Bulk Density, Swell and Material Settings',
  rock:'Bulk Density, Sell Price and Crusher Feed', concrete:'Bulk Density and Construction Specs',
  duff:'Bulk Density and Valley Clearing Specs', topsoil:'Bulk Density and Sand Beach Clearing',
  moraine:'Bulk Density and Screener Output Specs', 'quartz-gravel':'Bulk Density and Sell Price',
};

const attachmentAngles: Record<string, string> = {
  breaker:'Valley Location, Excavator Fit and Price', 'rock-claw':'Valley Location and Excavator Fit',
  tiltrotator:'Valley Location, Fit and Price', 'rock-bucket':'Excavator Fit and Shop Price',
  'planing-bucket':'Valley Location and Shop Price', 'digging-bucket':'Valley Location and Fit',
  'loader-planing-bucket':'Shop Price and Fit', 'loader-rock-bucket':'Shop Price and Loader Fit',
  'large-loader-bucket':'Valley Location and Fit', blade:'Crawler Dozer Fit and Grading Specs',
  winch:'Pickup Truck Fit and Recovery Pull Specs', 'tipper-body':'Hooklift Fit and Capacity Specs',
  'creek-pipe':'Shop Price and Culvert Crossing Specs', 'pallet-forks':'Wheel Loader Fit and Availability',
  'wheel-loader-bucket':'Fit and Availability', 'flipper-bucket':'Loader Fit and Availability',
  jib:'Wheel Loader Fit and Launch Availability', 'angle-plow':'Wheel Loader Fit and Availability',
  'truck-plow':'Hooklift Truck Fit and Availability', 'reversible-plow':'Farm Tractor Fit and Specs',
  'front-loader':'Farm Tractor Fit and Availability', 'front-loader-bucket':'Tractor Fit and Specs',
  'front-loader-forks':'Tractor Fit and Specs', 'tipping-trailer':'Machine Fit and Availability',
  'bale-trailer':'Towing Fit and Deck Dimensions', flatrack:'Hooklift Truck Fit and Deck Specs',
};

const machineAngles: Record<string, string> = {
  excavator:'Valley Rescue Location and Specs', 'crawler-dozer':'Locations and Blade Specs',
  'large-wheel-loader':'Locations and Bucket Fit', 'articulated-hauler':'Locations and Specs',
  'single-drum-roller':'Shop Price and Specs', 'pickup-truck':'Location and Recovery Specs',
  'hooklift-truck':'Valley Location and Body Fit', 'dirt-bike':'Valley Location and Engine Specs',
  'track-feeder':'Valley Location and Ore Specs', 'wheeled-crusher':'Valley Location and Specs',
  screener:'Price, Specs & What It Sorts', 'forward-station':'Locations and Shop Specs',
  'wheel-loader':'Specs and Early Access Availability', 'farm-tractor':'Specs and Launch Availability',
  'tracked-carrier':'Specs and Launch Availability', snowmobile:'Specs and Early Access Availability',
};

const materialDescriptions: Record<string, string> = {
  azurite:'Find the northwest Valley deposit for Dirt Town Azurite. Check the 600 per tonne sale rate, bulk density and the separate target in Valley’s Ore job.',
  quartz:'Find the 3 Valley pillars for Dirt Town Quartz. Check the 550 per tonne sale rate, the solid material’s density and how it differs from quartz gravel.',
  ironstone:'Find the Central Ironstone deposit in Dirt Town and plan a 50-tonne Ore delivery. Check its Valley coordinates, bulk density and base sale rate.',
  'northeast-ironstone':'Find Dirt Town Northeast Ironstone at X 405, Z −565 on Valley. Check its separate 50-tonne Ore objective and compare the density and sale rate.',
  gravel:'Check Dirt Town Gravel at 1,800 kg/m³. See how to get it from Valley’s crusher, what it sells for and where it fits in your road and fill estimates.',
  sand:'Plan Dirt Town Sand hauls with the 40-tonne Flower Hill target. Check the deposit pin, base sale rate and the separate Valley Sand Beach requirements.',
  roadmix:'Check historical Dirt Town Roadmix at 1,900 kg/m³, then see why build 27535554 reads it as Gravel in older saves and uses Gravel for dirt roads.',
  dirt:'Check Dirt Town Dirt at 1,600 kg/m³. Compare soil in place with loose spoil, check the base sale rate and choose equipment for a cut or fill job.',
  clay:'Check Dirt Town Clay at 1,600 kg/m³. Look up its base sale rate and swell, and see what to watch for when trying to sift it with a rock bucket.',
  asphalt:'Plan a paved surface with Dirt Town Asphalt at 2,400 kg/m³. Check its base rate and how the listed 0.1 m road surface sits above the gravel layer.',
  ice:'Check Dirt Town Ice at 917 kg/m³, compare its solid surface settings with snow and see why the launch sale price and pickup location are unverified.',
  snow:'Compare Dirt Town Snow at 200 kg/m³ and 85% swell. See what those terrain settings mean for a theoretical load and why its sale price is unverified.',
  rock:'Check Dirt Town Rock at 2,700 kg/m³. See the base sale rate, where to start on Valley and which machine can crush solid rock into gravel.',
  concrete:'Check Dirt Town Concrete at 2,400 kg/m³. Compare its listed rate and hard-surface settings for bridge decks or sidewalks in an earthworks estimate.',
  duff:'Check Dirt Town Duff at 1,300 kg/m³. Read its listed rate and see where to clear the organic surface layer before adding sand at Valley’s beach.',
  topsoil:'Check Dirt Town Topsoil at 1,300 kg/m³. See the base sale rate and when to keep stripped soil separate while preparing a roadbed or Valley’s beach.',
  moraine:'Check Dirt Town Moraine at 1,800 kg/m³ and see how the screener splits it into gravel and dirt. Compare the input rate and the two output materials.',
  'quartz-gravel':'Plan Dirt Town Quartz Gravel hauls at 3,000 kg/m³. Compare its loose density with the solid Valley pillars and check the 550 per tonne base rate.',
};

export function searchCopy(page: Article): readonly [string, string] {
  const routeCopy = pageCopy[page.path];
  if (routeCopy) return routeCopy;
  const slug = page.path.split('/').at(-1)!;
  if (page.path.startsWith('/wiki/materials/')) {
    return [`Dirt Town ${page.title} | ${materialAngles[slug]}`, materialDescriptions[slug]];
  }
  if (page.path.startsWith('/wiki/attachments/')) {
    const item = attachments.find(item => item.slug === slug)!;
    const count = machines.filter(machine => fitsMachine(item, machine.slug)).length;
    const fact = item.price === null ? `${count} configured ${count === 1 ? 'machine fit' : 'machine fits'}` : `a shop price of ${number(item.price)}`;
    return [`Dirt Town ${page.title} | ${attachmentAngles[slug]}`, `Check ${page.title} in Dirt Town for ${fact}. See where it can be found, which equipment it fits and whether it was available at launch.`];
  }
  const item = machines.find(item => item.slug === slug)!;
  const specs = item.power === null ? `${number(item.mass, 't')} chassis mass` : `${number(item.power, 'kW')} drive power`;
  return [`Dirt Town ${page.title} | ${machineAngles[slug]}`, `Check the Dirt Town ${page.title} for ${specs}, attachment fit and launch availability. See how to get it or which machine to use instead.`];
}
