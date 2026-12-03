import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import BrandMark from '@/components/site/BrandMark';
import { useCart } from '@/lib/cart';

const NAV = [
  { label: 'Shop', to: '/shop' },
  { label: 'Custom Furniture', to: '/custom' },
  { label: 'Portfolio', to: '/portfolio' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { count } = useCart();
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <header className="sticky top-0 z-50">
      <div className="bg-forest text-ivory/80" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <p className="mx-auto max-w-[1400px] px-6 py-2 text-center text-[0.62rem] uppercase tracking-[0.28em]">
          Handcrafted in Uganda · Prices in UGX
        </p>
      </div>

      <div className="border-b border-forest/10 bg-ivory/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-6 px-6 py-4">
          <BrandMark />

          <nav className="hidden items-center gap-9 lg:flex" aria-label="Main">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `link-underline text-[0.78rem] uppercase tracking-[0.16em] transition-colors ${
                    isActive ? 'text-forest' : 'text-forest/65 hover:text-forest'
                  }`
                }
              >
                {({ isActive }) => (
                  <span data-active={isActive}>{item.label}</span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/track"
              className="hidden text-[0.72rem] uppercase tracking-[0.18em] text-forest/60 transition-colors hover:text-forest sm:block"
            >
              Track order
            </Link>
            <Link
              to="/cart"
              aria-label="Open shopping bag"
              className="relative ml-2 flex h-12 w-12 items-center justify-center border border-forest/15 text-forest transition-colors hover:border-forest/40 hover:bg-forest hover:text-ivory"
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.5} />
              {count > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[0.62rem] font-medium text-forest">
                  {count}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              className="flex h-12 w-12 items-center justify-center border border-forest/15 text-forest lg:hidden"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="border-t border-forest/10 bg-ivory px-6 py-4 lg:hidden">
            <nav className="flex flex-col" aria-label="Mobile">
              {NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="border-b border-forest/10 py-4 text-lg font-display tracking-wide text-forest"
                >
                  {item.label}
                </Link>
              ))}
              <Link to="/track" className="py-4 text-sm uppercase tracking-[0.18em] text-forest/60">
                Track order
              </Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}