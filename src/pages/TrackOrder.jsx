import { useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/site/PageHeader';
import { useSiteSettings } from '@/lib/SiteSettingsContext';

export default function TrackOrder() {
  const settings = useSiteSettings();
  const [form, setForm] = useState({ order_ref: '', name: '', phone: '' });
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const whatsapp = (settings.whatsapp || '').replace(/[^0-9]/g, '');

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.order_ref.trim() || !form.name.trim() || !form.phone.trim()) {
      setError('Add your order reference, name and phone number.');
      return;
    }
    setStatus('sending');
    try {
      await base44.entities.Enquiry.create({
        name: form.name.trim(),
        phone: form.phone.trim(),
        order_ref: form.order_ref.trim(),
        subject: `Order update request — ${form.order_ref.trim()}`,
        message: `Customer asked for the status of order ${form.order_ref.trim()}.`,
        status: 'new',
      });
      setStatus('sent');
    } catch {
      setStatus('error');
      setError('We could not send that request. Please try again or call the workshop.');
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Order updates"
        title="Ask us where your order stands"
        description="Send your reference and we will come back to you with the current stage, production notes and delivery timing."
      />

      <section className="mx-auto grid max-w-[1100px] gap-12 px-6 py-14 lg:grid-cols-[1fr_0.8fr] lg:px-10 lg:py-20">
        <div>
          {status === 'sent' ? (
            <div className="border border-forest/25 bg-white/60 p-7">
              <p className="label-caps text-wood">Request received</p>
              <h2 className="mt-3 font-display text-2xl text-forest">We will be in touch shortly</h2>
              <p className="mt-3 text-sm leading-relaxed text-forest/60">
                Your request for order <span className="font-mono text-forest">{form.order_ref}</span> has
                reached the workshop. During working hours we normally reply the same day.
              </p>
              <Link to="/shop" className="mt-6 inline-flex min-h-12 items-center border border-forest/25 px-6 text-[0.72rem] uppercase tracking-[0.18em] text-forest hover:border-forest">
                Back to the shop
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="border border-wood/25 bg-white/60 p-7" noValidate>
              <div className="space-y-4">
                <label className="block">
                  <span className="field-label">Order reference</span>
                  <input
                    value={form.order_ref}
                    onChange={update('order_ref')}
                    placeholder="WL-2601-XXXX"
                    className="mt-2 min-h-12 w-full border border-wood/35 bg-white/70 px-4 text-sm text-forest placeholder:text-forest/30 focus:border-forest/55 focus:outline-none"
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="field-label">Name on the order</span>
                    <input
                      value={form.name}
                      onChange={update('name')}
                      className="mt-2 min-h-12 w-full border border-wood/35 bg-white/70 px-4 text-sm text-forest focus:border-forest/55 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="field-label">Phone number</span>
                    <input
                      value={form.phone}
                      onChange={update('phone')}
                      inputMode="tel"
                      className="mt-2 min-h-12 w-full border border-wood/35 bg-white/70 px-4 text-sm text-forest focus:border-forest/55 focus:outline-none"
                    />
                  </label>
                </div>
              </div>
              {error && <p className="mt-4 text-[0.78rem] text-destructive">{error}</p>}
              <button
                type="submit"
                disabled={status === 'sending'}
                className="mt-6 flex min-h-[52px] w-full items-center justify-center bg-forest px-6 text-[0.74rem] uppercase tracking-[0.18em] text-ivory transition-colors hover:bg-forest-deep disabled:bg-charcoal/40"
              >
                {status === 'sending' ? 'Sending…' : 'Request an update'}
              </button>
            </form>
          )}
        </div>

        <aside className="border border-wood/25 bg-ivory-deep/40 p-7 text-sm leading-relaxed text-forest/60">
          <p className="label-caps text-wood">Faster answers</p>
          <p className="mt-3">
            Have your reference or phone number ready. For urgent delivery questions, call the workshop
            directly — mobile money and delivery confirmations are handled by the same team.
          </p>
          <ul className="mt-5 space-y-2">
            {settings.phone && (
              <li>
                <a href={`tel:${settings.phone}`} className="text-forest hover:underline">{settings.phone}</a>
              </li>
            )}
            {settings.email && (
              <li>
                <a href={`mailto:${settings.email}`} className="text-forest hover:underline">{settings.email}</a>
              </li>
            )}
            {settings.hours && <li className="text-forest/50">{settings.hours}</li>}
          </ul>
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex min-h-11 items-center border border-forest/25 px-4 text-[0.7rem] uppercase tracking-[0.16em] text-forest hover:border-forest"
            >
              Chat on WhatsApp
            </a>
          )}
        </aside>
      </section>
    </>
  );
}