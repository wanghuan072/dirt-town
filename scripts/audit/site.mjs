import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { looseCutVolume, looseFillVolume, roadProfile } from '../../src/lib/tools/road-profile.ts';
import { grayscalePng } from '../../src/lib/tools/grayscale-png.ts';
import { calculateRoad, calculateHaul, deliveryBudget } from '../../src/lib/tools/calculations.ts';

const root = resolve('.next/server/app');
const read = file => readFileSync(resolve(root, file), 'utf8');
const sitemap = read('sitemap.xml.body');
const canonicalOrigin = 'https://dirt-town.org';
const revisions = JSON.parse(readFileSync('src/data/page-revisions.json','utf8'));
const urls = [...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>\s*<\/url>/g)]
  .map(([,url,date])=>({url:new URL(url),date:date.slice(0,10)}));
assert.equal(urls.length, 89, 'Expected all published pages in the sitemap');
const paths = new Set(urls.map(({url}) => url.pathname));
assert.equal(paths.size, urls.length, 'Sitemap contains duplicate routes');
for (const [file,prefix] of [['machines/machines','machines'],['wiki/attachments','wiki/attachments'],
  ['wiki/attachment-configurations','wiki/attachments'],['wiki/materials','wiki/materials'],['guides/guides','guides']]) {
  for(const {slug} of JSON.parse(readFileSync('src/data/'+file+'.json','utf8')))assert(paths.has('/'+prefix+'/'+slug),'Missing detail page '+slug);
}
for (const slug of ['privacy-policy','terms-of-service','copyright','about-us','contact-us']) {
  assert(paths.has('/legal/'+slug),'Missing legal page '+slug);
}
const titles = new Set();
const links = new Map();
const expectedTitles = new Map([
  ['/', 'Dirt Town | Wiki, Map, Guides, Demo & Tools'],
  ['/wiki', 'Dirt Town Wiki | Materials, Attachments & Achievements'],
  ['/interactive-map', 'Dirt Town Map | Valley, Flower Hill & Badlands Locations'],
  ['/guides', 'Dirt Town Guides | Demo Walkthrough & Beginner Guide'],
  ['/machines', 'Dirt Town Machines | Specs, Prices & Attachments'],
  ['/machines/screener', 'Dirt Town Screener | Price, Specs & What It Sorts'],
  ['/tools/profit-calculator', 'Dirt Town Profit Calculator | Money per Hour & Haul Income'],
  ['/tools', 'Dirt Town Tools | Trainers, Calculators & Machine Planner'],
]);
const decode = text => text.replace(/&(?:amp|quot|lt|gt|#x[0-9a-f]+|#\d+);/gi, entity => {
  const value = entity.slice(1,-1);
  if (value.startsWith('#')) return String.fromCodePoint(value.startsWith('#x') ? parseInt(value.slice(2),16) : Number(value.slice(1)));
  return {amp:'&',quot:'"',lt:'<',gt:'>'}[value];
});
const textOf = html => decode(html.replace(/<[^>]+>/g,' '));
for (const {url,date} of urls) {
  const path = url.pathname;
  assert.equal(url.origin,canonicalOrigin);
  assert.equal(date,revisions[url.pathname]?.date,url.pathname+' has the wrong sitemap revision');
  const html = read(url.pathname === '/' ? 'index.html' : url.pathname.slice(1) + '.html');
  assert(!html.includes('Compare game data'), path + ' still shows the comparison section');
  for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="((?:https?:)?\/\/[^\"]+)"/gi)) {
    assert(!/(^|\.)dirttowngame\.wiki$/i.test(new URL(href,url).hostname), path + ' still links to the comparison wiki');
  }
  const headings = [...html.matchAll(/<h1(?:\s[^>]*)?>(.*?)<\/h1>/gs)].map(([,heading]) => decode(heading.replace(/<[^>]+>/g,'')));
  assert.equal(headings.length, 1, path + ' must have one H1');
  const legal = path.startsWith('/legal/');
  if (!legal) assert(headings[0].includes('Dirt Town'), path + ' H1 needs the game name');
  const title = decode(html.match(/<title>([^<]+)<\/title>/)?.[1] ?? '');
  const description = decode(html.match(/name="description" content="([^"]+)"/)?.[1] ?? '');
  const expectedTitle = expectedTitles.get(path);
  assert(title.length <= 60 && title.includes(' | '), path + ' has an invalid SEO title: ' + title);
  if (expectedTitle) assert.equal(title, expectedTitle, path + ' has the wrong SEO title');
  else assert(title.length >= 50, path + ' has an SEO title under 50 characters');
  assert(!titles.has(title), path + ' has a duplicate title');
  titles.add(title);
  assert(description.length >= 120 && description.length <= 160, path + ' has an invalid description length');
  if (!legal) assert(/\d/.test(description), path + ' description needs a concrete number');
  assert(!/<meta[^>]*name="robots"[^>]*content="[^"]*noindex/i.test(html), path + ' is noindex');
  const logosRemoved = html.replace(/<(?:header|footer)\b[^>]*>[\s\S]*?<\/(?:header|footer)>/g, region => region.replace(/<img\b[^>]*dirt-town-mark[^>]*>/g,''));
  for (const [image] of logosRemoved.matchAll(/<img\b[^>]*>/g)) {
    const alt = image.match(/\balt="([^"]+)"/)?.[1];
    assert(alt && !/^(?:illustration|equipment image)\b/i.test(alt), path + ' image ALT missing or generic: ' + image);
  }
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
  assert(canonical && new URL(canonical).href === url.href, url.pathname + ' has the wrong canonical');
  assert(html.includes('property="og:image" content="'+canonicalOrigin+'/images/og-image.png"'),url.pathname+' has the wrong share image');
  assert(html.includes('name="twitter:card" content="summary_large_image"'),url.pathname+' has no large share card');
  assert(html.includes('href="/favicon.ico'),url.pathname+' has no tab icon');
  const jsonLd=[...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(([,json])=>JSON.parse(json));
  const graph = jsonLd.flatMap(data => data['@graph'] ?? []);
  const content = graph.find(entity => entity.url === url.href && entity['@id'] === url.href+'#content');
  assert(content, path + ' has no structured data for its canonical URL');
  assert.equal(content.name, headings[0], path + ' structured data name must match H1');
  if (content['@type'] === 'Article') {
    assert.equal(content.headline, headings[0], path + ' article headline must match H1');
    assert.equal(content.mainEntityOfPage.name, headings[0], path + ' article page name must match H1');
  }
  const games = graph.filter(entity => entity['@type'] === 'VideoGame');
  assert.equal(games.length, 1, path + ' must describe one game');
  assert.equal(content.about?.['@id'], games[0]['@id'], path + ' lacks a link to the game entity');
  assert.equal(games[0].publisher?.name, 'Skyturns');
  if (path.startsWith('/tools/')) {
    const apps = graph.filter(entity => entity['@type'] === 'SoftwareApplication');
    assert.equal(apps.length, 1, path + ' must have one software app');
    assert.equal(apps[0].name, headings[0], path + ' software app name must match H1');
    assert.equal(apps[0].offers?.price, 0);
    assert.equal(apps[0].operatingSystem, 'Web');
    assert.equal(apps[0].applicationCategory, 'GameApplication');
    assert.equal(apps[0].isPartOf?.['@id'], canonicalOrigin+'/#website');
    assert(graph.some(entity => entity['@type'] === 'BreadcrumbList'), path + ' lost breadcrumbs');
    const toolGuide = html.match(/<section\b[^>]*\bdata-tool-guide[^>]*>(.*?)<\/section>/s)?.[1] ?? '';
    const paragraphs = [...toolGuide.matchAll(/<p>(.*?)<\/p>/gs)].map(([,copy]) => textOf(copy.replace(/^<strong>.*?<\/strong>/s,'')));
    assert.equal(paragraphs.length, 3, path + ' must have three server-rendered help paragraphs');
    const wordCount = (paragraphs.join(' ').match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) ?? []).length;
    assert(wordCount >= 150 && wordCount <= 200, path + ' help text must be 150–200 words: ' + wordCount);
  }
  assert(!/>\s*(?:Illustration|Equipment image|Sample)\s*</i.test(html), path + ' shows an image placeholder label');
  if (path === '/') assert(!html.includes('Concept artwork'), 'Home still shows a generic image caption');
  if (path === '/wiki') {
    const subheads = [...html.matchAll(/<h2(?:\s[^>]*)?>(.*?)<\/h2>/gs)].map(([,heading]) => textOf(heading).trim());
    for (const topic of ['Materials','Attachments','Achievements']) {
      assert.equal(subheads.filter(heading => heading.endsWith(topic)).length, 1, 'Wiki must have one H2 for '+topic);
    }
    const achievementCount = JSON.parse(readFileSync('src/data/wiki/achievements.json','utf8')).filter(([name])=>name!=='Motocross').length;
    for (const copy of ['26 attachments with machine fit and prices', '18 materials with bulk density and sell value per tonne', `${achievementCount} unlockable Steam achievements and 1 legacy entry`]) {
      assert(html.includes('<p>'+copy+'</p>'), 'Wiki is missing the category card description: '+copy);
    }
  }
  if (path === '/wiki/materials') {
    assert.deepEqual([...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/gs)].map(([,heading])=>textOf(heading)), ['Material aliases']);
    const headings = [...html.matchAll(/<h3[^>]*><a href="(\/wiki\/materials\/[^"/]+)">([^<]+)<\/a><\/h3>/g)];
    const materials = JSON.parse(readFileSync('src/data/wiki/materials.json','utf8'));
    assert.deepEqual(headings.map(([,href,name])=>[href,decode(name)]), materials.map(({slug,title})=>['/wiki/materials/'+slug,title]));
  }
  const hasFaq = [content['@type']].flat().includes('FAQPage');
  assert.equal(hasFaq, path === '/', path + ' FAQ markup does not match placement');
  if (hasFaq) {
    const visibleFaq = new Map([...html.matchAll(/<details><summary>(.*?)<\/summary><p>(.*?)<\/p><\/details>/gs)]
      .map(([,question,answer]) => [textOf(question), textOf(answer).trim()]));
    assert.equal(visibleFaq.size, 10);
    assert.equal(content.mainEntity.length, 10);
    for (const question of content.mainEntity) {
      const answer = visibleFaq.get(question.name);
      assert(answer === question.acceptedAnswer.text || answer?.startsWith(question.acceptedAnswer.text+' '), 'FAQ markup must match the page');
    }
    for (const question of ['Is Dirt Town on Xbox or PS5?', 'Is Dirt Town on mobile or Android?', 'How much does Dirt Town cost?', 'Does Dirt Town support mods and Workshop?']) {
      assert(visibleFaq.has(question), 'Missing home FAQ: '+question);
    }
  }
  links.set(path, new Set());
  for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="(\/[^"#?]*)(?:[?#][^"]*)?"/g)) {
    assert(paths.has(href), url.pathname + ' links to an unknown internal page ' + href);
    links.get(path).add(href);
  }
}
const reachable = new Set(['/']);
for (let depth=0; depth<3; depth++) for (const path of [...reachable]) for (const link of links.get(path)) reachable.add(link);
assert.deepEqual([...paths].filter(path=>!reachable.has(path)), [], 'Pages must be reachable within three clicks');
assert(read('robots.txt.body').includes(canonicalOrigin+'/sitemap.xml'));
for (const asset of ['public/images/og-image.png','public/images/dirt-town-mark.png','src/app/favicon.ico'])assert(existsSync(asset),'Missing '+asset);
assert.equal(deliveryBudget(7,1,false,0).delivery,200);
assert.equal(deliveryBudget(8,1,false,0).delivery,null);
assert.deepEqual(deliveryBudget(7,13,false,4400),{over:false,middle:11,delivery:5600});
assert.equal(deliveryBudget(19,1,false,0).delivery,1000);
assert.equal(deliveryBudget(20,1,false,0).over,true);
assert.equal(deliveryBudget(20,1,true,0).delivery,0);
assert.equal(deliveryBudget(20,0,false,0).delivery,0);
const achievements=JSON.parse(readFileSync('src/data/wiki/achievements.json','utf8')).filter(([name])=>name!=='Motocross');
assert.equal(achievements.length,17);
assert.equal(achievements.filter(([,condition])=>condition.endsWith('Hidden.')).length,3);
assert(read('guides/winter-update.html').includes('Playtest preview'));
assert(read('guides/mods-and-workshop.html').includes('256 MB'));
assert(!read('updates.html').includes('27726672'));
const road = calculateRoad({length:95,start:20,end:10.5,interval:20,width:5,depth:0.2,density:2000,capacity:10});
assert(road);
assert.equal(road.grade, -10);
assert.equal(road.stakes.length, 6);
assert.deepEqual(road.stakes.at(-1), {distance:95,elevation:10.5});
assert.equal(road.volume, 95);
assert.equal(road.weight, 190);
assert.equal(road.trips, 10);
assert.equal(calculateRoad({length:95,start:0,end:1,interval:0,width:1,depth:1,density:1,capacity:1}), null);
const haul = calculateHaul({price:200,density:3000,volume:12,fill:80,capacity:18,minutes:10,target:10000,cost:100});
assert.deepEqual(haul, {payload:18,gross:3600,net:3500,hourly:21600,netHourly:21000,trips:3});
assert.equal(calculateHaul({price:0,density:1,volume:1,fill:100,capacity:1,minutes:1,target:1,cost:1})?.trips, null);
assert.deepEqual(calculateHaul({price:600,density:3000,volume:8,fill:0,capacity:20,minutes:10,target:10000,cost:100}), {payload:0,gross:0,net:-100,hourly:0,netHourly:-600,trips:null});
const profile = roadProfile([{distance:0,ground:12,target:10},{distance:20,ground:8,target:10}], 4);
assert.deepEqual(profile, {cut:40,fill:40,segments:[{start:0,end:20,grade:0,cut:40,fill:40}]});
assert.equal(roadProfile([{distance:0,ground:12,target:10},{distance:0,ground:8,target:10}], 4), null);
assert.equal(looseCutVolume(80,.25),100);
assert.equal(looseCutVolume(80,0),80);
assert.equal(looseCutVolume(80,null),null);
assert.equal(looseFillVolume(80,20),100);
assert.equal(looseFillVolume(80,0),80);
assert.equal(looseFillVolume(80,100),null);
assert.equal(looseFillVolume(80,null),null);
const png = Buffer.from(await (await grayscalePng(Uint8Array.of(0,90,180,255),2)).arrayBuffer());
assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a');
assert.equal(png.readUInt32BE(16),2);
assert.equal(png.readUInt32BE(20),2);
assert.equal(png[24],8);
assert.equal(png[25],0);
console.log('Audited ' + paths.size + ' prerendered routes, internal links, metadata, sitemap, robots and calculator cases.');
