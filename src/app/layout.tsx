import type { Metadata } from 'next';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/nunito-sans';
import '@/style/globals.css';
import { siteUrl } from '@/config/site';
import AppHeader from '@/components/layout/AppHeader';
import AppFooter from '@/components/layout/AppFooter';
export const metadata: Metadata = {metadataBase:new URL(siteUrl)};
export default function RootLayout({children}: Readonly<{children:React.ReactNode}>) {
  return <html lang="en"><body><a className="skip-link" href="#main">Skip to content</a><AppHeader/><main id="main">{children}</main><AppFooter/></body></html>;
}
