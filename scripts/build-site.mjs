import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require=createRequire(import.meta.url);
const buildDir='.next/server/app';
const revisionFile='src/data/page-revisions.json';
const digest=value=>createHash('sha256').update(value).digest('hex');
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());

function build() {
  const result=spawnSync(process.execPath,[require.resolve('next/dist/bin/next'),'build',...process.argv.slice(2)],{stdio:'inherit'});
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status??1);
}

function readBuildFile(path) {
  return readFileSync(resolve(buildDir,path),'utf8');
}

function decodeXml(value) {
  return value.replaceAll('&amp;','&');
}

function pageDigest(path) {
  const html=readBuildFile(path==='/'?'index.html':path.slice(1)+'.html');
  const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
  if(main===undefined)throw new Error('Missing main content for '+path);
  const assetHashes=new Map();
  const body=main.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<!--[\s\S]*?-->|<time\b[^>]*\bdata-editorial-date(?:="[^"]*")?[^>]*>[\s\S]*?<\/time>/gi,'')
    .replace(/<([a-z][\w:-]*)\b([^>]*?)>/gi,(_markup,tag,attributes)=>{
      const significant=[];
      for(const [,name,value] of attributes.matchAll(/\b(href|src|poster|alt|datetime|aria-label|value)="([^"]*)"/gi)){
        significant.push(name+'='+value);
        if(name!=='src'&&name!=='poster')continue;
        const asset=new URL(decodeXml(value),'https://dirt-town.org');
        const filePath=asset.pathname==='/_next/image'?asset.searchParams.get('url'):asset.pathname;
        if(asset.origin!=='https://dirt-town.org'||!filePath?.startsWith('/images/')||assetHashes.has(filePath))continue;
        const file=resolve('public', '.'+filePath);
        if(existsSync(file))assetHashes.set(filePath,digest(readFileSync(file)));
      }
      return '<'+tag+(significant.length?' '+significant.sort().join(' '):'')+'>';
    }).replace(/\s+/g,' ').trim();
  const title=html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]??'';
  const description=html.match(/<meta name="description" content="([^"]*)"/i)?.[1]??'';
  // The date we are calculating must not change the fingerprint on the second build.
  const data=[...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(([,json])=>JSON.stringify(JSON.parse(json),(key,value)=>key==='dateModified'?undefined:value));
  return digest(JSON.stringify({title,description,body,data,assets:[...assetHashes].sort()}));
}

build();
const sitemap=readBuildFile('sitemap.xml.body');
const paths=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([,url])=>new URL(decodeXml(url)).pathname).sort();
if(!paths.includes('/'))throw new Error('The build produced no canonical home page in the sitemap');

const previous=JSON.parse(readFileSync(revisionFile,'utf8'));
const next={};
let changes=0;
for(const path of paths){
  const fingerprint=pageDigest(path);
  const recorded=previous[path];
  if(recorded?.digest===fingerprint){
    next[path]=recorded;
  }else{
    next[path]={digest:fingerprint,date:today};
    changes++;
  }
}
if(!changes&&Object.keys(previous).length===paths.length){
  console.log('Page revisions are unchanged.');
}else{
  writeFileSync(revisionFile,JSON.stringify(next,null,2)+'\n');
  console.log('Recorded '+changes+' new or updated page revisions.');
  build();
}
