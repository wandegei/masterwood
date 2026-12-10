import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { base44, supabase } from '@/api/base44Client';
import { useCart } from '@/lib/cart';
import { useSiteSettings } from '@/lib/SiteSettingsContext';
import { PAYMENT_METHODS, formatUGX } from '@/lib/format';
import { saveOrderSnapshot } from '@/lib/orderStorage';

const EMPTY = {
  customer_name: '',
  phone: '',
  email: '',
  city: '',
  delivery_address: '',
  notes: '',
  payment_method: 'mtn_momo',
};

const buildRef = () => {
  const now = new Date();
  const stamp = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const token = (crypto.randomUUID?.() || String(Math.random())).replace(/-/g, '').slice(0, 4).toUpperCase();
  return `WL-${stamp}-${token}`;
};

export default function Checkout() {
  const { items, subtotal, clearCart } = useCart();
  const settings = useSiteSettings();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fee = Number(settings.delivery_fee_ugx || 0);
  const threshold = Number(settings.free_delivery_threshold_ugx || 0);
  const deliveryFee = threshold > 0 && subtotal >= threshold ? 0 : fee;
  const total = subtotal + deliveryFee;

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const validate = () => {
    const next = {};
    if (form.customer_name.trim().length < 2) next.customer_name = 'Enter your full name';
    if (!/^[0-9+\s()-]{7,20}$/.test(form.phone.trim())) next.phone = 'Enter a phone number we can reach you on';
    if (form.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address';
    }
    if (form.city.trim().length < 2) next.city = 'Enter your city or town';
    if (form.delivery_address.trim().length < 5) next.delivery_address = 'Enter the delivery address';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    if (!items.length) {
      setSubmitError('Your bag is empty.');
      return;
    }
    if (!validate()) return;

    setSubmitting(true);
    try {
      const unavailable = [];
      const lines = [];

      for (const line of items) {
        let product = null;
        try {
          product = await base44.entities.Product.get(line.product_id);
        } catch {
          product = null;
        }
        if (!product || product.active === false || product.availability === 'out_of_stock') {
          unavailable.push(line.name);
          continue;
        }
        const unitPrice = Number(product.price_ugx) || 0;
        lines.push({
          product_id: product.id,
          name: product.name,
          slug: product.slug,
          image_url: product.images?.[0] || '',
          unit_price_ugx: unitPrice,
          quantity: line.quantity,
          finish: line.finish || '',
          line_total_ugx: unitPrice * line.quantity,
        });
      }

      if (unavailable.length) {
        setSubmitError(
          `${unavailable.join(', ')} ${unavailable.length === 1 ? 'is' : 'are'} no longer available. Please update your bag.`
        );
        return;
      }

      const liveSubtotal = lines.reduce((sum, line) => sum + line.line_total_ugx, 0);
      const liveFee = threshold > 0 && liveSubtotal >= threshold ? 0 : fee;
      const orderRef = buildRef();

      const order = await base44.entities.Order.create({
        order_ref: orderRef,
        customer_name: form.customer_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        city: form.city.trim(),
        delivery_address: form.delivery_address.trim(),
        notes: form.notes.trim(),
        items: lines,
        subtotal_ugx: liveSubtotal,
        delivery_fee_ugx: liveFee,
        total_ugx: liveSubtotal + liveFee,
        payment_method: form.payment_method,
        payment_status: 'awaiting_payment',
        status: 'pending',
      });

      if (order.email) {
        try {
          const { error: notificationError } = await supabase.functions.invoke('send-order-notification', {
            body: { event: 'order_created', order_ref: order.order_ref, email: order.email },
          });
          if (notificationError) console.warn('Order confirmation email was not sent:', notificationError.message);
        } catch (notificationError) {
          console.warn('Order confirmation email was not sent:', notificationError);
        }
      }

      saveOrderSnapshot(order);
      clearCart();
      navigate(`/order/${order.order_ref}`, { state: { order }, replace: true });
    } catch (error) {
      setSubmitError(
        'We could not place the order just now. Please try again, or send it to us on WhatsApp from the contact page.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!items.length) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="font-display text-4xl text-forest">Nothing to check out</h1>
        <p className="mt-4 text-sm text-forest/60">Add a piece to your bag first, then come back here.</p>
        <Link to="/shop" className="mt-8 inline-flex min-h-12 items-center bg-forest px-6 text-[0.72rem] uppercase tracking-[0.18em] text-ivory">
          Shop furniture
        </Link>
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-[1400px] px-6 py-14 lg:px-10 lg:py-20">
      <Link to="/cart" className="inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.18em] text-forest/50 hover:text-forest">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to bag
      </Link>
      <h1 className="mt-6 font-display text-4xl text-forest">Checkout</h1>
      <p className="mt-3 max-w-lg text-sm text-forest/55">
        We only ask for what we need to build and deliver your furniture. Prices are in Uganda Shillings.
      </p>

      <form onSubmit={handleSubmit} className="mt-10 grid gap-10 lg:grid-cols-[1.3fr_0.7fr]" noValidate>
        <div className="space-y-8">
          <fieldset className="space-y-4">
            <legend className="label-caps text-wood">Your details</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" error={errors.customer_name}>
                <input value={form.customer_name} onChange={update('customer_name')} autoComplete="name" className="input-base" />
              </Field>
              <Field label="Phone (WhatsApp)" error={errors.phone}>
                <input value={form.phone} onChange={update('phone')} inputMode="tel" autoComplete="tel" placeholder="+256 …" className="input-base" />
              </Field>
              <Field label="Email (optional)" error={errors.email}>
                <input value={form.email} onChange={update('email')} type="email" autoComplete="email" className="input-base" />
              </Field>
              <Field label="City / town" error={errors.city}>
                <input value={form.city} onChange={update('city')} autoComplete="address-level2" className="input-base" />
              </Field>
            </div>
            <Field label="Delivery address" error={errors.delivery_address}>
              <textarea value={form.delivery_address} onChange={update('delivery_address')} rows={3} autoComplete="street-address" className="input-base resize-none" />
            </Field>
            <Field label="Notes for the workshop (optional)">
              <textarea value={form.notes} onChange={update('notes')} rows={2} placeholder="Access instructions, preferred delivery day, finish notes…" className="input-base resize-none" />
            </Field>
          </fieldset>

          <fieldset>
            <legend className="label-caps text-wood">Payment method</legend>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {PAYMENT_METHODS.map((method) => (
                <label
                  key={method.value}
                  className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                    form.payment_method === method.value
                      ? 'border-forest bg-forest/5'
                      : 'border-wood/25 hover:border-forest/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value={method.value}
                    checked={form.payment_method === method.value}
                    onChange={update('payment_method')}
                    className="mt-1 accent-[#24372E]"
                  />
                  <span>
                    <span className="block text-sm text-forest">{method.label}</span>
                    <span className="mt-0.5 block text-[0.72rem] text-forest/50">{method.hint}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-3 text-[0.72rem] leading-relaxed text-forest/45">
              Payment instructions are shown on your confirmation. Our team confirms the payment before the
              piece is released for delivery. Live mobile money collection needs provider approval and is not
              connected yet.
            </p>
          </fieldset>
        </div>

        <aside className="h-fit border border-wood/25 bg-white/60 p-6 lg:sticky lg:top-36">
          <h2 className="font-display text-2xl text-forest">Order summary</h2>
          <ul className="mt-5 space-y-4">
            {items.map((line) => (
              <li key={line.key} className="flex justify-between gap-3 text-sm">
                <div>
                  <p className="text-forest">{line.name}</p>
                  <p className="text-[0.72rem] text-forest/45">
                    {line.finish ? `${line.finish} · ` : ''}Qty {line.quantity}
                  </p>
                </div>
                <p className="whitespace-nowrap text-forest/80">{formatUGX(line.price_ugx * line.quantity)}</p>
              </li>
            ))}
          </ul>

          <dl className="mt-6 space-y-3 border-t border-wood/25 pt-4 text-sm">
            <div className="flex justify-between text-forest/70">
              <dt>Subtotal</dt>
              <dd>{formatUGX(subtotal)}</dd>
            </div>
            <div className="flex justify-between text-forest/70">
              <dt>Delivery</dt>
              <dd>{deliveryFee ? formatUGX(deliveryFee) : 'Quoted after confirmation'}</dd>
            </div>
            <div className="flex justify-between border-t border-wood/25 pt-3 text-base text-forest">
              <dt>Total</dt>
              <dd>{formatUGX(total)}</dd>
            </div>
          </dl>

          {submitError && (
            <p className="mt-4 border border-destructive/30 bg-destructive/5 px-4 py-3 text-[0.78rem] leading-relaxed text-destructive">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 flex min-h-[52px] w-full items-center justify-center bg-forest px-6 text-[0.74rem] uppercase tracking-[0.18em] text-ivory transition-colors hover:bg-forest-deep disabled:bg-charcoal/40"
          >
            {submitting ? 'Placing order…' : 'Place order'}
          </button>
          <p className="mt-4 flex items-start gap-2 text-[0.68rem] leading-relaxed text-forest/40">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Your details are only used to build, deliver and invoice this order.
          </p>
        </aside>
      </form>

      <style>{`
        .input-base {
          min-height: 48px;
          width: 100%;
          border: 1px solid rgba(152, 112, 74, 0.35);
          background: rgba(255,255,255,0.7);
          padding: 0.7rem 0.9rem;
          font-size: 0.9rem;
          color: #24372E;
        }
        .input-base::placeholder { color: rgba(36,55,46,0.35); }
        .input-base:focus { outline: none; border-color: rgba(36,55,46,0.55); }
      `}</style>
    </section>
  );
}

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <span className="mt-2 block">{children}</span>
      {error && <span className="mt-1.5 block text-[0.72rem] text-destructive">{error}</span>}
    </label>
  );
}