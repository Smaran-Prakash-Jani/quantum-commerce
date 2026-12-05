import type { Metadata, Viewport } from 'next';
import { Archivo } from 'next/font/google';
import './globals.css';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://quantum-commerce.vercel.app'),
  title: { default: 'Quantum: desk objects in aluminium, steel and knit', template: '%s | Quantum' },
  description: 'A demo store for Quantum, a made-up brand of headphones, keyboards and desk tools. Fast pages, a one-page checkout and simulated payments.',
  openGraph: { type: 'website', siteName: 'Quantum' },
};

export const viewport: Viewport = { themeColor: '#e9e8e4' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={archivo.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
