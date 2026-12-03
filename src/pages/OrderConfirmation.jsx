import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import PaymentInstructions from '@/components/orders/PaymentInstructions';
import { useSiteSettings } from '@/lib/SiteSettingsContext';
import { ORDER_STATUS, formatUGX, shortDate } from '@/lib/format';
import { getOrderSnapshot } from '@/lib/orderStorage';

const TRACK = ['pending', 'confirmed', 'in_production', 'ready', 'delivered'];

export default function OrderConfirmation() {
  const { ref } = useParams();
  const location = useLocation();
  const settings = useSiteSettings();
  const order = location.state?.order || getOrderSnapshot(ref);

  const whatsapp = (settings.whatsapp || '').replace(/[^0-9]/g, '');

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <p className="label-caps text-wood">Order {ref}</p>
        <h1 className="mt-4 font-display text-4xl text-forest">We can't show this order on this device</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-forest/60">
          Order details are stored in the browser that placed the order. Send us the reference and we will
          confirm the status and payment details directly.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/track" className="inline-flex min-h-12 items-center bg-forest px-6 text-[0.72rem] uppercase tracking-[0.18em] text-ivory">
            Request an update
          </Link>
          <Link to="/contact" className="inline-flex min-h-12 items-center border border-forest/25 px-6 text-[0.72rem] uppercase tracking-[0.18em] text-forest">
            Contact the workshop
          </Link>
        </div>
      </div>
    );
  }

  const activeIndex = TRACK.indexOf(order.status);

  return (
    <section className="mx-auto max-w-[1100px] px-6 py-14 lg:px-10 lg:py-20">
      <div className="border border-wood/25 bg-white/60 p-7 lg:p-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-forest">
              <CheckCircle2 className="h-5 w-5 text-forest" />
              <p className="label-caps">Order received</p>
            </div>
            <h1 className="mt-4 font-display text-4xl text-forest">Thank you — your order is with us</h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-forest/60">
              Our team will confirm availability, delivery timing and payment with you. Keep this reference:
            </p>
            <p className="mt-4 inline-block border border-forest/25 bg-ivory px-4 py-2 font-mono text-lg tracking-[0.12em] text-forest">
              {order.order_ref}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="label-caps text-forest/40">Placed</p>
            <p className="mt-1 text-sm text-forest/70">{shortDate(order.created_date)}</p>
          </div>
        </div>

        {order.status !== 'cancelled' && (
          <ol className="mt-10 grid grid-cols-2 gap-px bg-wood/20 sm:grid-cols-5">
            {TRACK.map((step, index) => {
              const label = ORDER_STATUS.find((item) => item.value === step)?.label || step;
              const reached = index <= activeIndex;
              return (
                <li key={step} className={`px-4 py-4 ${reached ? 'bg-forest text-ivory' : 'bg-white/70 text-forest/45'}`}>
                  <p className="text-[0.6rem] uppercase tracking-[0.16em]">{`0${index + 1}`}</p>
                  <p className="mt-1 text-[0.8rem]">{label}</p>
                </li>
              );
            })}
          </ol>
        )}

        <div className="mt-10 grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <h2 className="font-display text-2xl text-forest">Your pieces</h2>
            <ul className="mt-4 divide-y divide-wood/20 border-y border-wood/25">
              {order.items?.map((line) => (
                <li key={`${line.product_id}-${line.finish}`} className="flex justify-between gap-4 py-3 text-sm">
                  <div>
                    <p className="text-forest">{line.name}</p>
                    <p className="text-[0.72rem] text-forest/45">
                      {line.finish ? `${line.finish} · ` : ''}Qty {line.quantity}
                    </p>
                  </div>
                  <p className="whitespace-nowrap text-forest/80">{formatUGX(line.line_total_ugx)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between text-forest/70">
                <dt>Subtotal</dt>
                <dd>{formatUGX(order.subtotal_ugx)}</dd>
              </div>
              <div className="flex justify-between text-forest/70">
                <dt>Delivery</dt>
                <dd>{order.delivery_fee_ugx ? formatUGX(order.delivery_fee_ugx) : 'Quoted separately'}</dd>
              </div>
              <div className="flex justify-between border-t border-wood/25 pt-3 text-base text-forest">
                <dt>Total</dt>
                <dd>{formatUGX(order.total_ugx)}</dd>
              </div>
            </dl>

            <div className="mt-8 text-sm leading-relaxed text-forest/60">
              <p className="label-caps text-forest/40">Delivering to</p>
              <p className="mt-2 text-forest/80">{order.customer_name}</p>
              <p>{order.phone}</p>
              {order.email && <p>{order.email}</p>}
              <p>{order.delivery_address}</p>
              <p>{order.city}</p>
              {order.notes && <p className="mt-2 italic text-forest/45">“{order.notes}”</p>}
            </div>
          </div>

          <div className="space-y-4">
            <PaymentInstructions method={order.payment_method} settings={settings} />
            <div className="border border-wood/25 bg-ivory-deep/40 p-5 text-[0.78rem] leading-relaxed text-forest/60">
              <p className="label-caps text-forest/40">Need to change something?</p>
              <p className="mt-3">
                Reply with your reference and we will update the order. Made-to-order pieces can normally be
                adjusted before work starts.
              </p>
              {whatsapp && (
                <a
                  href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello Woodline, my order reference is ${order.order_ref}.`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex min-h-11 items-center border border-forest/25 px-4 text-[0.7rem] uppercase tracking-[0.16em] text-forest hover:border-forest"
                >
                  Message us on WhatsApp
                </a>
              )}
            </div>
            <Link to="/shop" className="block text-[0.7rem] uppercase tracking-[0.16em] text-forest/50 hover:text-forest">
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}