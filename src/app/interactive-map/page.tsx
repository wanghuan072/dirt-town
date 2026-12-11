import Image from 'next/image';
import { ChevronRight } from 'lucide-react';
import { byPath } from '@/lib/data/content';
import InteractiveMap from '@/page/maps/InteractiveMap';
import JsonLd from '@/seo/JsonLd';
import { metadataFor } from '@/seo/metadata';
import { pageSchema } from '@/seo/page-schema';
import { pageHeading } from '@/seo/page-heading';
import styles from '@/style/page/content/content.module.css';

const page = byPath('/interactive-map')!;

export const metadata = metadataFor(page);

export default function Page() {
  return <div className={'container '+styles.page}>
    <JsonLd data={pageSchema(page,[{path:'/',title:'Home'},page],[],'/images/gameplay/valley-gap.webp')}/>
    <nav className={styles.crumbs} aria-label="Breadcrumb">
      <a href="/">Home</a><ChevronRight size={14} aria-hidden="true"/><span aria-current="page">{page.title}</span>
    </nav>
    <section className={styles.banner} data-catalog="true">
      <div><h1>{pageHeading(page)}</h1><p>{page.description}</p></div>
      <span className={styles.mapScenery}><Image src="/images/gameplay/valley-gap.webp"
        alt="Dirt Town Valley opening tour overlooking a forested gorge" fill unoptimized loading="eager"/></span>
    </section>
    <InteractiveMap/>
  </div>;
}
