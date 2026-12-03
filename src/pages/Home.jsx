import Hero from '@/components/home/Hero';
import Pillars from '@/components/home/Pillars';
import CategoryGrid from '@/components/home/CategoryGrid';
import FeaturedProducts from '@/components/home/FeaturedProducts';
import CraftProcess from '@/components/home/CraftProcess';
import PortfolioPreview from '@/components/home/PortfolioPreview';
import CommissionBand from '@/components/home/CommissionBand';
import ContactBand from '@/components/home/ContactBand';
import { useSiteSettings } from '@/lib/SiteSettingsContext';

export default function Home() {
  const settings = useSiteSettings();

  return (
    <>
      <Hero />
      <Pillars />
      <CategoryGrid />
      <FeaturedProducts />
      <CraftProcess />
      <PortfolioPreview />
      <CommissionBand />
      <ContactBand settings={settings} />
    </>
  );
}