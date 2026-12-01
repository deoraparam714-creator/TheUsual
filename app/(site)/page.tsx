import type { Metadata } from 'next';
import { MerchTeaser } from '@/components/site/Merch';
import { Hero } from '@/components/site/home/Hero';
import { LunchOptions } from '@/components/site/home/LunchOptions';
import { MenuRail } from '@/components/site/home/MenuRail';
import { FindUs } from '@/components/site/home/More';
import { Protein } from '@/components/site/home/Protein';
import { TallyScene } from '@/components/site/home/TallyScene';
import { SignOff } from '@/components/site/SignOff';
import { businessJsonLd } from '@/lib/seo';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default function HomePage() {
  return (
    <div className="home-motion">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessJsonLd()) }} />
      <Hero />
      <LunchOptions />
      <TallyScene />
      <Protein />
      <MenuRail />
      <FindUs />
      <MerchTeaser />
      <SignOff pop />
    </div>
  );
}
