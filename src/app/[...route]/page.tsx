import { notFound } from 'next/navigation';
import { byPath, pages } from '@/lib/data/content';
import ContentPage from '@/page/content/ContentPage';
import { metadataFor } from '@/seo/metadata';

// Unlisted slugs must resolve against the request before returning a 404.
export const instant = false;

type Props = { params: Promise<{route:string[]}> };
export function generateStaticParams() {
  return pages.filter(page=>page.path!=='/interactive-map').map(page=>({route:page.path.slice(1).split('/')}));
}
async function resolvePage(params: Props['params']) {
  const {route} = await params;
  return byPath('/'+route.join('/')) ?? notFound();
}
export async function generateMetadata({params}: Props) {
  const {route} = await params;
  const page = byPath('/'+route.join('/'));
  return page ? metadataFor(page) : {title:'Page not found | Dirt Town',robots:{index:false}};
}
export default async function Page({params}: Props) {
  return <ContentPage page={await resolvePage(params)} />;
}
