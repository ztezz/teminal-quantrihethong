import type {Metadata, Viewport} from 'next';
import './globals.css'; // Global styles
import {ServiceWorkerRegistration} from './ServiceWorkerRegistration';
import {ChristmasExperience} from './components/festive/ChristmasExperience';
import {LiquidGlassCanvas} from './components/LiquidGlassCanvas';

const THEME_INIT_SCRIPT = `(function(){try{var k="nodeshell-ui-theme";var r=window.localStorage.getItem(k);var p=(r==="light"||r==="dark"||r==="system")?r:"dark";var t=p==="system"?(window.matchMedia&&window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):p;var d=document.documentElement;d.dataset.uiTheme=t;d.style.colorScheme=t;var m=document.querySelector('meta[name="theme-color"]');if(m){m.setAttribute("content",t==="light"?"#eef3fb":"#0a0f1c");}}catch(e){document.documentElement.dataset.uiTheme="dark";document.documentElement.style.colorScheme="dark";}})();`;

export const metadata: Metadata = {
  title: 'NodeShell Control Center',
  description: 'Trung tâm quản trị, giám sát và vận hành server',
  applicationName: 'NodeShell Control Center',
  appleWebApp: {
    capable: true,
    title: 'NodeShell',
    statusBarStyle: 'black-translucent',
  },
};

export const viewport: Viewport = {
  themeColor: '#0a0f1c',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{__html: THEME_INIT_SCRIPT}} />
      </head>
      <body suppressHydrationWarning>
        <LiquidGlassCanvas />
        <ServiceWorkerRegistration />
        {children}
        <ChristmasExperience />
      </body>
    </html>
  );
}
