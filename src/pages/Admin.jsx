import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, LayoutDashboard, Loader2, Lock, Package, Settings as SettingsIcon } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import BrandMark from '@/components/site/BrandMark';
import AdminOverview from '@/components/admin/AdminOverview';
import AdminProducts from '@/components/admin/AdminProducts';
import AdminCategories from '@/components/admin/AdminCategories';
import AdminOrders from '@/components/admin/AdminOrders';
import AdminCustomers from '@/components/admin/AdminCustomers';
import AdminRequests from '@/components/admin/AdminRequests';
import AdminEnquiries from '@/components/admin/AdminEnquiries';
import AdminProjects from '@/components/admin/AdminProjects';
import AdminSettings from '@/components/admin/AdminSettings';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'orders', label: 'Orders' },
  { key: 'customers', label: 'Customers' },
  { key: 'requests', label: 'Custom requests' },
  { key: 'enquiries', label: 'Enquiries' },
  { key: 'products', label: 'Products' },
  { key: 'categories', label: 'Categories' },
  { key: 'portfolio', label: 'Portfolio' },
  { key: 'settings', label: 'Business details' },
];

export default function Admin() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState('overview');
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    let active = true;
    base44.auth.me()
      .then((current) => {
        if (active) setUser(current);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    base44.entities.Category.list({ sort: 'sort_order', limit: 100 })
      .then((result) => setCategories(asArray(result)))
      .catch(() => setCategories([]));
  }, [user]);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory">
        <Loader2 className="h-6 w-6 animate-spin text-forest" />
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="flex min-h-screen flex-col bg-forest text-ivory">
        <div className="mx-auto flex w-full max-w-[1100px] items-center justify-between px-6 py-6">
          <BrandMark variant="light" compact />
          <Link to="/" className="inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.16em] text-ivory/60 hover:text-ivory">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to the website
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 items-center px-6 pb-20">
          <div className="w-full border border-ivory/20 bg-forest-deep/60 p-8">
            <Lock className="h-5 w-5 text-gold" />
            <h1 className="mt-4 font-display text-3xl text-ivory">Staff access only</h1>
            <p className="mt-3 text-[0.88rem] leading-relaxed text-ivory/60">
              {user
                ? 'This account does not have admin access to Woodline Interiors. Ask the business owner to grant admin access.'
                : 'Sign in with the account that manages this app — the same account you use to edit Woodline Interiors — then open this page again.'}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/login?returnTo=/admin"
                className="inline-flex min-h-11 items-center bg-gold px-5 text-[0.7rem] uppercase tracking-[0.16em] text-forest transition-colors hover:bg-gold-deep"
              >
                Staff sign in
              </Link>
              <Link
                to="/contact"
                className="inline-flex min-h-11 items-center border border-ivory/25 px-5 text-[0.7rem] uppercase tracking-[0.16em] text-ivory/70 hover:border-gold hover:text-gold"
              >
                Contact the workshop
              </Link>
            </div>
            <p className="mt-4 text-[0.75rem] leading-relaxed text-ivory/40">
              Customer browsing, the shop and checkout stay open to everyone on this site.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory">
      <header className="border-b border-forest/10 bg-forest text-ivory">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-6 py-5 lg:px-8">
          <div className="flex items-center gap-5">
            <BrandMark variant="light" compact />
            <span className="hidden h-8 w-px bg-ivory/20 sm:block" />
            <p className="hidden text-[0.68rem] uppercase tracking-[0.2em] text-ivory/50 sm:block">Staff dashboard</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden text-[0.72rem] text-ivory/50 sm:block">{user.full_name || user.email}</span>
            <Link to="/" className="inline-flex min-h-10 items-center gap-2 border border-ivory/25 px-4 text-[0.68rem] uppercase tracking-[0.16em] text-ivory/80 hover:border-gold hover:text-gold">
              <ArrowLeft className="h-3.5 w-3.5" /> Website
            </Link>
          </div>
        </div>
        <div className="mx-auto max-w-[1400px] px-6 lg:px-8">
          <nav className="flex gap-1 overflow-x-auto pb-0" aria-label="Dashboard sections">
            {TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                aria-current={tab === item.key}
                className={`whitespace-nowrap border-b-2 px-4 py-3 text-[0.7rem] uppercase tracking-[0.14em] transition-colors ${
                  tab === item.key ? 'border-gold text-gold' : 'border-transparent text-ivory/55 hover:text-ivory'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-6 py-8 lg:px-8">
        {tab === 'overview' && <AdminOverview onOpenTab={setTab} />}
        {tab === 'orders' && <AdminOrders />}
        {tab === 'customers' && <AdminCustomers />}
        {tab === 'requests' && <AdminRequests />}
        {tab === 'enquiries' && <AdminEnquiries />}
        {tab === 'products' && <AdminProducts categories={categories} />}
        {tab === 'categories' && <AdminCategories onChange={setCategories} />}
        {tab === 'portfolio' && <AdminProjects />}
        {tab === 'settings' && <AdminSettings />}

        <footer className="mt-12 flex flex-wrap items-center gap-4 border-t border-wood/20 pt-6 text-[0.68rem] uppercase tracking-[0.14em] text-forest/35">
          <span className="inline-flex items-center gap-1.5"><LayoutDashboard className="h-3.5 w-3.5" /> Woodline Interiors</span>
          <span className="inline-flex items-center gap-1.5"><Package className="h-3.5 w-3.5" /> Prices in UGX</span>
          <span className="inline-flex items-center gap-1.5"><SettingsIcon className="h-3.5 w-3.5" /> Admin account required</span>
        </footer>
      </main>
    </div>
  );
}