import { createContext, useContext, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';

const SiteSettingsContext = createContext({});

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);

export function SiteSettingsProvider({ children }) {
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    let active = true;
    base44.entities.SiteSettings.list('-updated_date', 1)
      .then((result) => {
        if (active) setSettings(asArray(result)[0] || {});
      })
      .catch(() => {
        if (active) setSettings({});
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <SiteSettingsContext.Provider value={settings || {}}>{children}</SiteSettingsContext.Provider>
  );
}

export const useSiteSettings = () => useContext(SiteSettingsContext) || {};