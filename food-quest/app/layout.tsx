import type { Metadata, Viewport } from 'next';
import { DM_Sans, Fraunces, Space_Mono } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({ subsets: ['latin'], axes: ['SOFT', 'WONK', 'opsz'], variable: '--font-fraunces', display: 'swap' });
const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans', display: 'swap' });
const spaceMono = Space_Mono({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-space-mono', display: 'swap' });

// Vercel sets VERCEL_PROJECT_PRODUCTION_URL automatically; NEXT_PUBLIC_SITE_URL overrides it for a custom domain.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

const title = 'Lunch, honestly. A Bengaluru lunch study';
const description = 'How do students and office-goers in Bengaluru really do weekday lunch? About 90 seconds, mostly taps, and anonymous.';
const short = 'A 90-second, mostly-tap look at how Bengaluru really does weekday lunch.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: 'Lunch, honestly.',
  // A research tool shared by link: keep it out of search results.
  robots: { index: false, follow: false },
  openGraph: {
    type: 'website',
    siteName: 'Lunch, honestly.',
    locale: 'en_IN',
    title,
    description: short,
  },
  twitter: { card: 'summary_large_image', title, description: short },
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
    <html lang="en-IN" className={`${fraunces.variable} ${dmSans.variable} ${spaceMono.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
