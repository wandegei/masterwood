import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, Trash2 } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { useCart } from '@/lib/cart';
import { useSiteSettings } from '@/lib/SiteSettingsContext';
import { formatUGX, AVAILABILITY } from '@/lib/format';

export default function Cart() {
  const { items, updateQuantity, removeItem, subtotal, count } = useCart();
  const settings = useSiteSettings();

  const fee = Number(settings.delivery_fee_ugx || 0);
  const threshold = Number(settings.free_delivery_threshold_ugx || 0);
  const deliveryApplies = subtotal > 0 && !(threshold > 0 && subtotal >= threshold);

  if (!items.length) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <p className="label-caps text-wood">Your bag</p>
        <h1 className="mt-4 font-display text-4xl text-forest">Your bag is empty</h1>
        <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-forest/60">
          Browse the catalogue for ready-made pieces, or tell us what you need and we will build it.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/shop" className="inline-flex min-h-12 items-center bg-forest px-6 text-[0.72rem] uppercase tracking-[0.18em] text-ivory">
            Shop furniture
          </Link>
          <Link to="/custom" className="inline-flex min-h-12 items-center border border-forest/25 px-6 text-[0.72rem] uppercase tracking-[0.18em] text-forest">
            Commission a piece
          </Link>
        </div>
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-[1400px] px-6 py-14 lg:px-10 lg:py-20">
      <div className="flex items-end justify-between border-b border-wood/25 pb-6">
        <div>
          <p className="label-caps text-wood">Your bag</p>
          <h1 className="mt-3 font-display text-4xl text-forest">Review your pieces</h1>
        </div>
        <p className="text-[0.78rem] text-forest/50">{count} item{count === 1 ? '' : 's'}</p>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="divide-y divide-wood/20 border-y border-wood/25">
          {items.map((line) => {
            const availability = AVAILABILITY[line.availability] || AVAILABILITY.in_stock;
            return (
              <div key={line.key} className="flex flex-col gap-4 py-6 sm:flex-row">
                <Link to={`/product/${line.slug}`} className="h-32 w-full shrink-0 overflow-hidden bg-ivory-deep sm:w-28">
                  {line.image_url ? (
                    <Image src={line.image_url} alt={line.name} fittingType="fill" className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full bg-gradient-to-br from-ivory-deep to-gold/20" />
                  )}
                </Link>

                <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:justify-between">
                  <div>
                    <Link to={`/product/${line.slug}`} className="font-display text-xl text-forest hover:text-forest-deep">
                      {line.name}
                    </Link>
                    {line.finish && <p className="mt-1 text-[0.78rem] text-forest/50">Finish: {line.finish}</p>}
                    <p className={`mt-2 inline-block px-2 py-0.5 text-[0.58rem] uppercase tracking-[0.16em] ${availability.tone}`}>
                      {availability.label}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-6 sm:flex-col sm:items-end sm:justify-between">
                    <div className="flex h-10 items-center border border-wood/30">
                      <button
                        type="button"
                        onClick={() => updateQuantity(line.key, line.quantity - 1)}
                        aria-label={`Reduce quantity of ${line.name}`}
                        className="flex h-full w-9 items-center justify-center text-forest/60 hover:text-forest"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm text-forest">{line.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(line.key, line.quantity + 1)}
                        aria-label={`Increase quantity of ${line.name}`}
                        className="flex h-full w-9 items-center justify-center text-forest/60 hover:text-forest"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-forest">{formatUGX(line.price_ugx * line.quantity)}</p>
                      <button
                        type="button"
                        onClick={() => removeItem(line.key)}
                        className="mt-1 inline-flex items-center gap-1 text-[0.65rem] uppercase tracking-[0.14em] text-forest/40 hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="h-fit border border-wood/25 bg-white/60 p-6 lg:sticky lg:top-36">
          <h2 className="font-display text-2xl text-forest">Order summary</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between text-forest/70">
              <dt>Subtotal</dt>
              <dd>{formatUGX(subtotal)}</dd>
            </div>
            <div className="flex justify-between text-forest/70">
              <dt>Delivery</dt>
              <dd>{fee === 0 ? 'Quoted after confirmation' : formatUGX(deliveryApplies ? fee : 0)}</dd>
            </div>
            <div className="flex justify-between border-t border-wood/25 pt-3 text-base text-forest">
              <dt>Total</dt>
              <dd>{formatUGX(subtotal + (deliveryApplies ? fee : 0))}</dd>
            </div>
          </dl>
          <p className="mt-4 text-[0.72rem] leading-relaxed text-forest/45">
            {settings.delivery_note ||
              'All prices are in Uganda Shillings. Delivery is arranged with you after the order is confirmed.'}
          </p>
          <Link
            to="/checkout"
            className="group mt-6 flex min-h-[52px] items-center justify-center gap-3 bg-forest px-6 text-[0.74rem] uppercase tracking-[0.18em] text-ivory transition-colors hover:bg-forest-deep"
          >
            Proceed to checkout
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link to="/shop" className="mt-4 block text-center text-[0.7rem] uppercase tracking-[0.16em] text-forest/50 hover:text-forest">
            Continue shopping
          </Link>
        </aside>
      </div>
    </section>
  );
}