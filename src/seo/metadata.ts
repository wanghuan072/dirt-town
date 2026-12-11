import type { Metadata } from 'next';
import type { Article } from '@/types/content';
import { absoluteUrl } from './page-schema';
import { lastModifiedFor } from './page-revisions';
import { searchCopy } from './search-copy';
export const heroArt = '/images/hero/quarry.webp';
const socialImage = '/images/og-image.png';
export function metadataFor(page: Article): Metadata {
  const [title, description] = searchCopy(page);
  const url=absoluteUrl(page.path);
  const image={url:absoluteUrl(socialImage),width:1200,height:630,alt:'Dirt Town fan site artwork with earthmoving machines at a forest quarry'};
  const modifiedTime=lastModifiedFor(page.path)??page.date??undefined;
  return {
    title, description,
    alternates:{canonical:url},
    openGraph:{siteName:'Dirt Town',title,description,url,locale:'en_US',images:[image],
      ...(page.type==='Article'?{type:'article',modifiedTime}:{type:'website'})},
    twitter:{card:'summary_large_image',title,description,images:[{url:image.url,alt:image.alt}]},
  };
}
