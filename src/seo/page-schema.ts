import { siteUrl, steam } from '@/config/site';
import type {Article} from '@/types/content';
import {lastModifiedFor} from './page-revisions';
import {pageHeading} from './page-heading';

export const absoluteUrl=(path:string)=>new URL(path,siteUrl).href;
const publisherId=siteUrl+'/#publisher';
const websiteId=siteUrl+'/#website';
const gameId=steam+'#game';
type FAQ = readonly [question: string, answer: string, link?: string];

export const publisher={
  '@type':'Organization','@id':publisherId,name:'Dirt-town.org',url:absoluteUrl('/'),
  logo:{'@type':'ImageObject',url:absoluteUrl('/images/dirt-town-mark.png'),width:256,height:256},
};

export function pageSchema(page:Article,trail:{path:string;title:string}[],children:Article[]=[],image?:string,faq:readonly FAQ[] = []) {
  const url=absoluteUrl(page.path);
  const heading=pageHeading(page);
  const dateModified=lastModifiedFor(page.path)??page.date??undefined;
  const breadcrumbId=url+'#breadcrumbs';
  const tool = page.type === 'WebApplication';
  const type=page.path==='/legal/about-us'?'AboutPage':page.path==='/legal/contact-us'?'ContactPage':tool?'WebPage':page.type??'WebPage';
  const breadcrumb=trail.length?{
    '@type':'BreadcrumbList','@id':breadcrumbId,itemListElement:trail.map(({path,title},index)=>({
      '@type':'ListItem',position:index+1,name:title,item:absoluteUrl(path),
    })),
  }:null;
  return {'@context':'https://schema.org','@graph':[
    publisher,
    {'@type':'WebSite','@id':websiteId,url:absoluteUrl('/'),name:'Dirt Town',inLanguage:'en',publisher:{'@id':publisherId}},
    {'@type':'VideoGame','@id':gameId,name:'Dirt Town',publisher:{'@type':'Organization',name:'Skyturns'},gamePlatform:'Steam',url:steam},
    ...(breadcrumb?[breadcrumb]:[]),
    {'@type':faq.length?[type,'FAQPage']:type,'@id':url+'#content',name:heading,description:page.description,url,inLanguage:'en',about:{'@id':gameId},
      isPartOf:{'@id':websiteId},...(image?{image:absoluteUrl(image)}:{}),
      ...(breadcrumb&&type!=='Article'?{breadcrumb:{'@id':breadcrumbId}}:{}),
      ...(type==='Article'?{headline:heading,mainEntityOfPage:{'@type':'WebPage','@id':url,name:heading},
        author:{'@id':publisherId},publisher:{'@id':publisherId},...(dateModified?{dateModified}:{})}:{}),
      ...(tool?{mainEntity:{'@id':url+'#app'}}:{}),
      ...(faq.length?{mainEntity:faq.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))}:{}),
      ...(children.length?{mainEntity:{'@id':url+'#items'}}:{}),
    },
    ...(tool?[{'@type':'SoftwareApplication','@id':url+'#app',name:heading,description:page.description,url,
      applicationCategory:'GameApplication',operatingSystem:'Web',isAccessibleForFree:true,
      offers:{'@type':'Offer',price:0},isPartOf:{'@id':websiteId}}]:[]),
    ...(children.length?[{'@type':'ItemList','@id':url+'#items',itemListElement:children.map((item,index)=>({
      '@type':'ListItem',position:index+1,name:item.title,url:absoluteUrl(item.path),
    }))}]:[]),
  ]};
}
