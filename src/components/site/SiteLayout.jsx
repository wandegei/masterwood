import { Outlet } from 'react-router-dom';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import BottomTabs from '@/components/site/BottomTabs';
import { SiteSettingsProvider, useSiteSettings } from '@/lib/SiteSettingsContext';

function SiteChrome() {
  const settings = useSiteSettings();
  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <SiteHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter settings={settings} />
      {/* Space so the fixed mobile bar never covers footer content */}
      <div className="h-[60px] lg:hidden" aria-hidden />
      <BottomTabs />
    </div>
  );
}

export default function SiteLayout() {
  return (
    <SiteSettingsProvider>
      <SiteChrome />
    </SiteSettingsProvider>
  );
}