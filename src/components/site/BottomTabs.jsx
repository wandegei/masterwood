import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingBag, Search, Settings } from 'lucide-react';
import { useCart } from '@/lib/cart';
import { cn } from '@/lib/utils';

const TABS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/shop', label: 'Shop', icon: LayoutGrid },
  { to: '/cart', label: 'Cart', icon: ShoppingBag, badge: true },
  { to: '/track', label: 'Track', icon: Search },
  { to: '/account', label: 'Settings', icon: Settings },
];

export default function BottomTabs() {
  const { count } = useCart();
  const location = useLocation();

  return (
    <nav
      aria-label="Quick navigation"
      className="no-select fixed inset-x-0 bottom-0 z-40 border-t border-forest/10 bg-ivory/95 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <ul className="mx-auto flex max-w-[1400px] items-stretch justify-between">
        {TABS.map(({ to, label, icon: Icon, badge }) => {
          const active = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
          return (
            <li key={to} className="flex-1">
              <Link
                to={to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-[60px] w-full flex-col items-center justify-center gap-1 text-[0.6rem] uppercase tracking-[0.12em] transition-colors',
                  active ? 'text-forest' : 'text-forest/55 hover:text-forest'
                )}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" strokeWidth={1.5} />
                  {badge && count > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[0.58rem] font-medium text-forest">
                      {count}
                    </span>
                  )}
                </span>
                <span>{label}</span>
                {active && <span className="absolute top-0 h-0.5 w-8 bg-gold" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}