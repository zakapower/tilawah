import type { ReactNode } from 'react'
import type { Metadata, Viewport } from 'next'
import { IBM_Plex_Sans, Literata } from 'next/font/google'
import { AppProvider } from '@/context/AppContext'
import { QuranAudioProvider } from '@/context/QuranAudioContext'
import { Header } from '@/components/Header'
import { OverlayScrollbar } from '@/components/OverlayScrollbar'
import { QuranPlayerBar } from '@/components/QuranPlayerBar'
import { ScrollToTop } from '@/components/ScrollToTop'
import { getRequestLang } from '@/lib/request-lang'
import { getSiteOrigin, SITE_NAME } from '@/lib/site'
import './globals.css'

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-sans',
})

const literata = Literata({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-display-face',
})

export const metadata: Metadata = {
  metadataBase: new URL(getSiteOrigin()),
  applicationName: SITE_NAME,
  title: {
    default: SITE_NAME,
    template: `${SITE_NAME} - %s`,
  },
  appleWebApp: {
    capable: true,
    title: 'Tilāwah',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icon.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/icon.png', sizes: '192x192', type: 'image/png' }],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f3f5f2' },
    { media: '(prefers-color-scheme: dark)', color: '#101512' },
  ],
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const lang = await getRequestLang()
  return (
    <html
      lang={lang}
      className={`${ibmPlexSans.variable} ${literata.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link
          rel="preload"
          href="/fonts/UthmanicHafs1Ver18.woff2"
          as="font"
          type="font/woff2"
          crossOrigin=""
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var d=document.documentElement;var th=localStorage.getItem('qh-theme');if(th!=='dark'&&th!=='light'){th='dark'}d.setAttribute('data-theme',th);d.style.colorScheme=th;var rm=localStorage.getItem('qh-reading-mode');if(rm==='ar'||rm==='tr'||rm==='both')d.setAttribute('data-reading-mode',rm);var rw=localStorage.getItem('qh-reader-width');if(rw==='narrow'||rw==='normal'||rw==='wide')d.setAttribute('data-reader-width',rw);var ls=localStorage.getItem('qh-line-spacing');if(ls==='compact'||ls==='normal'||ls==='relaxed')d.setAttribute('data-line-spacing',ls);var fa=localStorage.getItem('qh-font-ar');if(fa)d.style.setProperty('--reader-ar-scale',fa);var ft=localStorage.getItem('qh-font-tr');if(ft)d.style.setProperty('--reader-tr-scale',ft);var coarse=window.matchMedia&&window.matchMedia('(pointer: coarse)').matches;var touch=('ontouchstart' in window)||navigator.maxTouchPoints>0;if(coarse||touch){d.setAttribute('data-touch','1')}var mark=function(){d.setAttribute('data-touch','1')};window.addEventListener('touchstart',mark,{once:true,passive:true});window.addEventListener('pointerdown',function(e){if(e.pointerType==='touch'||e.pointerType==='pen')mark()},{once:true,passive:true})}catch(e){}})()`,
          }}
        />
      </head>
      <body>
        <AppProvider initialLang={lang}>
          <QuranAudioProvider>
            <ScrollToTop />
            <OverlayScrollbar />
            <div className="app-shell">
              <Header />
              <main>{children}</main>
            </div>
            <QuranPlayerBar />
          </QuranAudioProvider>
        </AppProvider>
      </body>
    </html>
  )
}
