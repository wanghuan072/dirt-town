import { siteUrl } from '@/config/site';
import type {Article} from '@/types/content';
import {lastModifiedFor} from './page-revisions';

export const absoluteUrl=(path:string)=>new URL(path,siteUrl).href;
const publisherId=siteUrl+'/#publisher';
const websiteId=siteUrl+'/#website';

export const publisher={
  '@type':'Organization','@id':publisherId,name:'Dirt-town.org',url:absoluteUrl('/'),
  logo:{'@type':'ImageObject',url:absoluteUrl('/images/dirt-town-mark.png'),width:256,height:256},
};

export function pageSchema(page:Article,trail:{path:string;title:string}[],children:Article[]=[],image?:string) {
  const url=absoluteUrl(page.path);
  const dateModified=lastModifiedFor(page.path)??page.date??undefined;
  const breadcrumbId=url+'#breadcrumbs';
  const type=page.path==='/legal/about-us'?'AboutPage':page.path==='/legal/contact-us'?'ContactPage':page.type??'WebPage';
  const breadcrumb=trail.length?{
    '@type':'BreadcrumbList','@id':breadcrumbId,itemListElement:trail.map(({path,title},index)=>({
      '@type':'ListItem',position:index+1,name:title,item:absoluteUrl(path),
    })),
  }:null;
  return {'@context':'https://schema.org','@graph':[
    publisher,
    {'@type':'WebSite','@id':websiteId,url:absoluteUrl('/'),name:'Dirt Town',inLanguage:'en',publisher:{'@id':publisherId}},
    ...(breadcrumb?[breadcrumb]:[]),
    {'@type':type,'@id':url+'#content',name:page.title,description:page.description,url,inLanguage:'en',
      isPartOf:{'@id':websiteId},...(image?{image:absoluteUrl(image)}:{}),
      ...(breadcrumb&&type!=='Article'?{breadcrumb:{'@id':breadcrumbId}}:{}),
      ...(type==='Article'?{headline:page.title,mainEntityOfPage:{'@type':'WebPage','@id':url},
        author:{'@id':publisherId},publisher:{'@id':publisherId},...(dateModified?{dateModified}:{})}:{}),
      ...(type==='WebApplication'?{applicationCategory:'GameApplication',operatingSystem:'Web browser',isAccessibleForFree:true}:{}),
      ...(children.length?{mainEntity:{'@id':url+'#items'}}:{}),
    },
    ...(children.length?[{'@type':'ItemList','@id':url+'#items',itemListElement:children.map((item,index)=>({
      '@type':'ListItem',position:index+1,name:item.title,url:absoluteUrl(item.path),
    }))}]:[]),
  ]};
}
