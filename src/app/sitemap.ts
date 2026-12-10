import type { MetadataRoute } from 'next';
import { siteUrl } from '@/config/site';
import { pages } from '@/lib/data/content';
import { lastModifiedFor } from '@/seo/page-revisions';
export default function sitemap(): MetadataRoute.Sitemap {
  return [{url:new URL('/',siteUrl).href,lastModified:lastModifiedFor('/')},
    ...pages.map(page=>({url:new URL(page.path,siteUrl).href,lastModified:lastModifiedFor(page.path)??page.date??undefined}))];
}
