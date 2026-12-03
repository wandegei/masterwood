import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import BrandMark from '@/components/site/BrandMark';

export default function SiteFooter({ settings = {} }) {
  const has = (value) => Boolean(value && String(value).trim());

  return (
    <footer className="bg-forest text-ivory">
      <div className="mx-auto max-w-[1400px] px-6 py-16 lg:px-10 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <BrandMark variant="light" />
            <p className="mt-6 max-w-xs text-sm leading-relaxed text-ivory/60">
              Craftsmanship meets modern living. Furniture, joinery and interior fittings made
              to order for homes and businesses across Uganda.
            </p>
          </div>

          <div>
            <p className="label-caps text-gold/80">Explore</p>
            <ul className="mt-5 space-y-3 text-sm text-ivory/70">
              <li><Link className="link-underline" to="/shop">Shop furniture</Link></li>
              <li><Link className="link-underline" to="/custom">Custom furniture</Link></li>
              <li><Link className="link-underline" to="/portfolio">Portfolio</Link></li>
              <li><Link className="link-underline" to="/about">About Woodline</Link></li>
            </ul>
          </div>

          <div>
            <p className="label-caps text-gold/80">Care</p>
            <ul className="mt-5 space-y-3 text-sm text-ivory/70">
              <li><Link className="link-underline" to="/policies?tab=delivery">Delivery</Link></li>
              <li><Link className="link-underline" to="/policies?tab=returns">Returns</Link></li>
              <li><Link className="link-underline" to="/policies?tab=warranty">Warranty</Link></li>
              <li><Link className="link-underline" to="/policies?tab=faqs">FAQs</Link></li>
            </ul>
          </div>

          <div>
            <p className="label-caps text-gold/80">Contact</p>
            <ul className="mt-5 space-y-3 text-sm text-ivory/70">
              {has(settings.phone) ? (
                <li><a className="link-underline" href={`tel:${settings.phone}`}>{settings.phone}</a></li>
              ) : (
                <li className="text-ivory/40">Phone to be added</li>
              )}
              {has(settings.email) ? (
                <li><a className="link-underline" href={`mailto:${settings.email}`}>{settings.email}</a></li>
              ) : (
                <li className="text-ivory/40">Email to be added</li>
              )}
              {has(settings.address) ? (
                <li>{settings.address}</li>
              ) : (
                <li className="text-ivory/40">Showroom location to be added</li>
              )}
            </ul>
            <Link
              to="/contact"
              className="mt-6 inline-flex items-center gap-2 border-b border-gold/50 pb-1 text-[0.72rem] uppercase tracking-[0.2em] text-gold"
            >
              Send an enquiry <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-ivory/15 pt-6 text-[0.72rem] text-ivory/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Woodline Interiors. All prices in Uganda Shillings.</p>
          <div className="flex flex-wrap gap-5">
            <Link to="/policies?tab=privacy" className="hover:text-ivory">Privacy</Link>
            <Link to="/policies?tab=terms" className="hover:text-ivory">Terms</Link>
            <Link to="/policies?tab=refunds" className="hover:text-ivory">Refunds</Link>
            <Link to="/admin" className="hover:text-ivory">Staff</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}