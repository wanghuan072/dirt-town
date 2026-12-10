import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { looseCutVolume, looseFillVolume, roadProfile } from '../../src/lib/tools/road-profile.ts';
import { grayscalePng } from '../../src/lib/tools/grayscale-png.ts';
import { calculateRoad, calculateHaul } from '../../src/lib/tools/calculations.ts';

const root = resolve('.next/server/app');
const read = file => readFileSync(resolve(root, file), 'utf8');
const sitemap = read('sitemap.xml.body');
const canonicalOrigin = 'https://dirt-town.org';
const revisions = JSON.parse(readFileSync('src/data/page-revisions.json','utf8'));
const urls = [...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>\s*<\/url>/g)]
  .map(([,url,date])=>({url:new URL(url),date:date.slice(0,10)}));
assert(urls.length > 20, 'Expected the standard XML sitemap with revision dates');
const paths = new Set(urls.map(({url}) => url.pathname));
assert.equal(paths.size, urls.length, 'Sitemap contains duplicate routes');
for (const [file,prefix] of [['machines/machines','machines'],['wiki/attachments','wiki/attachments'],
  ['wiki/attachment-configurations','wiki/attachments'],['wiki/materials','wiki/materials'],['guides/guides','guides']]) {
  for(const {slug} of JSON.parse(readFileSync('src/data/'+file+'.json','utf8')))assert(paths.has('/'+prefix+'/'+slug),'Missing detail page '+slug);
}
for (const slug of ['privacy-policy','terms-of-service','copyright','about-us','contact-us']) {
  assert(paths.has('/legal/'+slug),'Missing legal page '+slug);
}
for (const {url,date} of urls) {
  assert.equal(url.origin,canonicalOrigin);
  assert.equal(date,revisions[url.pathname]?.date,url.pathname+' has the wrong sitemap revision');
  const html = read(url.pathname === '/' ? 'index.html' : url.pathname.slice(1) + '.html');
  assert.equal((html.match(/<h1(?=\s|>)/g) ?? []).length, 1, url.pathname + ' must have one H1');
  assert(html.includes('<title>') && html.includes('name="description"'), url.pathname + ' is missing metadata');
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
  assert(canonical && new URL(canonical).href === url.href, url.pathname + ' has the wrong canonical');
  assert(html.includes('property="og:image" content="'+canonicalOrigin+'/images/og-image.png"'),url.pathname+' has the wrong share image');
  assert(html.includes('name="twitter:card" content="summary_large_image"'),url.pathname+' has no large share card');
  assert(html.includes('href="/favicon.ico'),url.pathname+' has no tab icon');
  const jsonLd=[...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(([,json])=>JSON.parse(json));
  assert(jsonLd.some(data=>data['@graph']?.some(entity=>entity.url===url.href&&entity['@id']===url.href+'#content')),url.pathname+' has no structured data for its canonical URL');
  for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="(\/[^"#?]*)(?:[?#][^"]*)?"/g)) {
    assert(paths.has(href), url.pathname + ' links to an unknown internal page ' + href);
  }
}
assert(read('robots.txt.body').includes(canonicalOrigin+'/sitemap.xml'));
for (const asset of ['public/images/og-image.png','public/images/dirt-town-mark.png','src/app/favicon.ico'])assert(existsSync(asset),'Missing '+asset);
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
