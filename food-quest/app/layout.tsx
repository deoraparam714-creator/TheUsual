import type { Metadata, Viewport } from 'next';
import { DM_Sans, Fraunces } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({ subsets: ['latin'], axes: ['SOFT', 'WONK', 'opsz'], variable: '--font-fraunces', display: 'swap' });
const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans', display: 'swap' });

// Vercel sets VERCEL_PROJECT_PRODUCTION_URL automatically; NEXT_PUBLIC_SITE_URL overrides it for a custom domain.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

const description = 'A quick interactive experience exploring how Bengaluru eats, chooses and spends on everyday meals. 11 questions, about 3 minutes, fully anonymous.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'The Food Quest — Decode Bengaluru’s food habits',
  description,
  applicationName: 'The Food Quest',
  // A research tool shared by link: keep it out of search results.
  robots: { index: false, follow: false },
  openGraph: {
    type: 'website',
    siteName: 'The Food Quest',
    locale: 'en_IN',
    title: 'The Food Quest — Decode Bengaluru’s food habits',
    description: '11 questions. 3 minutes. How does Bengaluru really eat?',
  },
  twitter: { card: 'summary_large_image', title: 'The Food Quest', description: '11 questions. 3 minutes. How does Bengaluru really eat?' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: '#F6F0E4',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${fraunces.variable} ${dmSans.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
