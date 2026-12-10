import type { Article } from '@/types/content';

export const legal: Article[] = [
  {
    path:'/legal/privacy-policy', title:'Privacy Policy',
    description:'How Dirt Town handles saved workshop settings, email, external media and technical request data.',
    sections:[
      ['Visiting the site','You can read guides, use the map and open the workshop without creating an account. When your browser requests a page, the infrastructure that serves it may handle your IP address, browser details, the requested page and the time of the request. Hosting providers manage their own technical logs.'],
      ['Settings saved on this device','The map, mission checklist and some tools use browser storage to remember choices such as pins, routes, paint schemes and road stations. Clearing site data removes these saved settings. A map image selected for a local preview is loaded in your browser and is not uploaded by that tool.'],
      ['Links, media and shared plans','Steam, YouTube and other services have their own privacy practices. Media hosted by a third party may contact that provider when loaded. A share link can contain the settings you chose to share. Anyone who receives the link may be able to read those settings.'],
      ['Email and privacy requests','When you send us an email, we receive your address, message and any attachments you include. We use that information to respond and assess the issue you report. For privacy questions or requests about information you sent by email, contact us at the address below.'],
    ],
  },
  {
    path:'/legal/terms-of-service', title:'Terms of Service',
    description:'Terms for using the Dirt Town fan site, including its guides, map and browser tools.',
    sections:[
      ['Using the site','The guides, database pages and tools are for playing and learning about Dirt Town. Use the site lawfully and avoid activity that interferes with other visitors or attempts to bypass access controls. The game, Steam and community services have their own terms.'],
      ['Game updates and estimates','Early Access updates can change prices, controls, mission rules and equipment placement. Match the guide or table to the edition you are playing. Calculators help you plan a job and depend on the values you enter. Some workshop results use simplified physics or estimates.'],
      ['Saved plans and outside links','Local saves can be lost when you clear browser data or switch devices. Use any available export feature if you need to keep a copy. External sites and media may change or become unavailable.'],
      ['Availability and contact','We may revise, pause or remove a feature as the site or game changes. To the extent permitted by applicable law, the site is offered without a guarantee of uninterrupted availability or accuracy. These terms do not limit rights that applicable law gives you. Send questions to the address below.'],
    ],
  },
  {
    path:'/legal/copyright', title:'Copyright',
    description:'Rights in the site’s original work, the use of Dirt Town game material and how to report a rights concern.',
    sections:[
      ['Site content','Dirt-town.org reserves its rights in original editorial writing, artwork and other material it owns. Rights in third-party material remain with the appropriate owners. Linking to a page does not grant permission to republish it.'],
      ['Game material and trademarks','Dirt Town is developed and published by Skyturns. Game names, marks, screenshots and other game assets remain the property of their respective rights holders. This fan site uses game material to identify and explain gameplay.'],
      ['Reporting a rights concern','Email the exact page URL, identify the work and material at issue, and explain your relationship to the rights holder. Include your preferred contact details so we can follow up. We review the specific material identified and may seek clarification or update the page.'],
    ],
  },
  {
    path:'/legal/about-us', title:'About Us',
    description:'Who runs the Dirt Town fan site and how the guides, equipment data and workshop estimates are maintained.',
    sections:[
      ['Who this site is for','Dirt-town.org is an independent fan site for Skyturns’ Dirt Town. It helps players find equipment, work through site jobs and plan the next load, road or purchase. The site is maintained under the Dirt-town.org name.'],
      ['How we check game information','We keep Demo and Early Access instructions separate. Equipment specifications and coordinates are checked against the game configuration available to us. Steam announcements establish patch changes. If the game build or the exact behavior is uncertain, we describe the limit beside the affected information.'],
      ['How to read workshop results','The road planner uses measured station levels and game material settings where they can be applied. The browser practice yards teach the order of machine movements with simplified soil and collision models. Check the game’s controls and mission prompts for your save.'],
      ['Corrections','If a machine, route or price differs in your game, send the page URL and your edition or build number. Details such as the site name, coordinates and steps you followed help us check the report.'],
    ],
  },
  {
    path:'/legal/contact-us', title:'Contact Us',
    description:'Email Dirt-town.org about gameplay corrections, tool issues, privacy questions or copyright concerns.',
    sections:[
      ['Gameplay corrections','Include the page URL, the site or machine name, and whether you were in the Demo or Early Access. For a location report, add coordinates or a screenshot with enough landmarks to identify the spot.'],
      ['Website and tool issues','Include your browser and device, the page address, and the steps that led to the issue. A screenshot of the error can help. Leave out passwords, login codes and other sensitive information.'],
      ['Game support, privacy and rights','For help buying, launching or updating the game, use Steam or Skyturns’ official channels. For questions about this site’s privacy practices or material on a specific page, describe the issue and include the relevant URL.'],
    ],
  },
];
