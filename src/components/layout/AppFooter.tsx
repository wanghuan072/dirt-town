import Image from 'next/image';
import { fanSiteNotice, navigation, siteDomain } from '@/config/site';
import { featuredTools } from '@/lib/data/content';
import { legal } from '@/lib/data/legal';
import styles from '@/style/layout/shell.module.css';
const copyrightYear=new Date().getUTCFullYear();

export default function AppFooter() {
  return <footer className={styles.footer}><div className="container">
    <div className={styles.footerMain}><a className={styles.logo} href="/"><Image src="/images/dirt-town-mark.png" width={36} height={36} alt=""/>Dirt Town</a><nav aria-label="Footer navigation">{navigation.map(([title,path])=><a key={path} href={path}>{title}</a>)}</nav></div>
    <nav className={styles.footerLinks} aria-label="Workshop">{featuredTools.map(({path,title})=><a key={path} href={path}>{title}</a>)}</nav>
    <nav className={styles.footerLinks} aria-label="Legal"><strong>Legal</strong>{legal.map(({path,title})=><a key={path} href={path}>{title}</a>)}</nav>
    <div className={styles.footerLinks} data-copyright><p>Copyright © {copyrightYear} {siteDomain}. All rights reserved.</p><p>{fanSiteNotice}</p></div>
  </div></footer>;
}
