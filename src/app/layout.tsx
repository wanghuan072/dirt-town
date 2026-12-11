import type { Metadata } from 'next';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/nunito-sans';
import '@/style/globals.css';
import { siteUrl } from '@/config/site';
import AppHeader from '@/components/layout/AppHeader';
import AppFooter from '@/components/layout/AppFooter';
export const metadata: Metadata = {metadataBase:new URL(siteUrl)};
export default function RootLayout({children}: Readonly<{children:React.ReactNode}>) {
  return <html lang="en">
    <head>
      {/* eslint-disable-next-line @next/next/next-script-for-ga -- This site uses a plain script for its GTM snippet. */}
      <script dangerouslySetInnerHTML={{__html: `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());

        {
          const tag = document.createElement('script');
          tag.async = true;
          tag.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-N6C3FJ4T';
          document.head.appendChild(tag);
        }
      `}} />
    </head>
    <body><a className="skip-link" href="#main">Skip to content</a><AppHeader/><main id="main">{children}</main><AppFooter/></body>
  </html>;
}
