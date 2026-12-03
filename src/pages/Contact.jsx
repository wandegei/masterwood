import { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/site/PageHeader';
import { useSiteSettings } from '@/lib/SiteSettingsContext';

const SUBJECTS = ['Furniture enquiry', 'Custom commission', 'Order or delivery', 'Trade / commercial project', 'Something else'];

export default function Contact() {
  const settings = useSiteSettings();
  const whatsapp = (settings.whatsapp || '').replace(/[^0-9]/g, '');

  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: SUBJECTS[0], message: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your name';
    if (!form.email.trim() && !form.phone.trim()) next.contact = 'Add an email or a phone number so we can reply';
    if (form.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) next.email = 'Enter a valid email address';
    if (form.message.trim().length < 10) next.message = 'Tell us a little more';
    setErrors(next);
    if (Object.keys(next).length) return;

    setStatus('sending');
    try {
      await base44.entities.Enquiry.create({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        subject: form.subject,
        message: form.message.trim(),
        status: 'new',
      });
      setStatus('sent');
      setForm({ name: '', email: '', phone: '', subject: SUBJECTS[0], message: '' });
    } catch {
      setStatus('error');
    }
  };

  const details = [
    settings.phone && { icon: Phone, label: 'Telephone', value: settings.phone, href: `tel:${settings.phone}` },
    whatsapp && { icon: MessageCircle, label: 'WhatsApp', value: settings.whatsapp, href: `https://wa.me/${whatsapp}` },
    settings.email && { icon: Mail, label: 'Email', value: settings.email, href: `mailto:${settings.email}` },
    settings.address && { icon: MapPin, label: 'Showroom', value: settings.address, href: null },
    settings.hours && { icon: Clock, label: 'Opening hours', value: settings.hours, href: null },
  ].filter(Boolean);

  return (
    <>
      <PageHeader
        eyebrow="Contact"
        title="Talk to the workshop"
        description="Questions about a piece, a quotation or an order in progress — send a message and our team will reply."
      />

      <section className="mx-auto grid max-w-[1400px] gap-12 px-6 py-14 lg:grid-cols-[1.1fr_0.9fr] lg:px-10 lg:py-20">
        <div>
          {status === 'sent' ? (
            <div className="border border-forest/25 bg-white/60 p-8">
              <CheckCircle2 className="h-6 w-6 text-forest" />
              <h2 className="mt-4 font-display text-3xl text-forest">Message received</h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-forest/60">
                Thank you — your enquiry is with the team. During working hours we normally reply the same day.
              </p>
              <button
                type="button"
                onClick={() => setStatus('idle')}
                className="mt-6 inline-flex min-h-11 items-center border border-forest/25 px-5 text-[0.7rem] uppercase tracking-[0.16em] text-forest hover:border-forest"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4 border border-wood/25 bg-white/60 p-7 lg:p-8" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="field-label">Name</span>
                  <input value={form.name} onChange={update('name')} className="mt-2 min-h-12 w-full border border-wood/35 bg-white/70 px-4 text-sm text-forest focus:border-forest/55 focus:outline-none" />
                  {errors.name && <span className="mt-1.5 block text-[0.72rem] text-destructive">{errors.name}</span>}
                </label>
                <label className="block">
                  <span className="field-label">Phone</span>
                  <input value={form.phone} onChange={update('phone')} inputMode="tel" className="mt-2 min-h-12 w-full border border-wood/35 bg-white/70 px-4 text-sm text-forest focus:border-forest/55 focus:outline-none" />
                </label>
                <label className="block">
                  <span className="field-label">Email</span>
                  <input value={form.email} onChange={update('email')} type="email" className="mt-2 min-h-12 w-full border border-wood/35 bg-white/70 px-4 text-sm text-forest focus:border-forest/55 focus:outline-none" />
                  {errors.email && <span className="mt-1.5 block text-[0.72rem] text-destructive">{errors.email}</span>}
                </label>
                <label className="block">
                  <span className="field-label">Subject</span>
                  <select value={form.subject} onChange={update('subject')} className="mt-2 min-h-12 w-full border border-wood/35 bg-white/70 px-3 text-sm text-forest focus:border-forest/55 focus:outline-none">
                    {SUBJECTS.map((subject) => (
                      <option key={subject} value={subject}>{subject}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block">
                <span className="field-label">Message</span>
                <textarea
                  value={form.message}
                  onChange={update('message')}
                  rows={6}
                  placeholder="Tell us what you are looking for, and where you are based."
                  className="mt-2 w-full resize-none border border-wood/35 bg-white/70 px-4 py-3 text-sm text-forest placeholder:text-forest/30 focus:border-forest/55 focus:outline-none"
                />
                {errors.message && <span className="mt-1.5 block text-[0.72rem] text-destructive">{errors.message}</span>}
                {errors.contact && <span className="mt-1.5 block text-[0.72rem] text-destructive">{errors.contact}</span>}
              </label>
              {status === 'error' && (
                <p className="text-[0.78rem] text-destructive">
                  We could not send that message. Please try again, or call the workshop.
                </p>
              )}
              <button
                type="submit"
                disabled={status === 'sending'}
                className="flex min-h-[52px] w-full items-center justify-center bg-forest px-6 text-[0.74rem] uppercase tracking-[0.18em] text-ivory transition-colors hover:bg-forest-deep disabled:bg-charcoal/40 sm:w-auto sm:px-10"
              >
                {status === 'sending' ? 'Sending…' : 'Send enquiry'}
              </button>
            </form>
          )}
        </div>

        <aside className="space-y-4">
          <div className="border border-wood/25 bg-ivory-deep/40 p-6">
            <p className="label-caps text-wood">Business details</p>
            {details.length ? (
              <ul className="mt-4 space-y-4 text-sm">
                {details.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.label} className="flex gap-3">
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-wood" strokeWidth={1.5} />
                      <div>
                        <p className="field-label">{item.label}</p>
                        {item.href ? (
                          <a href={item.href} target={item.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="mt-1 block text-forest hover:underline">
                            {item.value}
                          </a>
                        ) : (
                          <p className="mt-1 text-forest/80">{item.value}</p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-[0.85rem] leading-relaxed text-forest/55">
                Contact details are added by the business in the staff dashboard and will appear here, in the
                footer and on every order confirmation.
              </p>
            )}
          </div>

          {(settings.instagram || settings.facebook || settings.tiktok) && (
            <div className="border border-wood/25 bg-white/60 p-6">
              <p className="label-caps text-wood">Follow the workshop</p>
              <div className="mt-4 flex flex-wrap gap-3 text-[0.75rem] uppercase tracking-[0.16em]">
                {settings.instagram && <a href={settings.instagram} target="_blank" rel="noreferrer" className="text-forest hover:underline">Instagram</a>}
                {settings.facebook && <a href={settings.facebook} target="_blank" rel="noreferrer" className="text-forest hover:underline">Facebook</a>}
                {settings.tiktok && <a href={settings.tiktok} target="_blank" rel="noreferrer" className="text-forest hover:underline">TikTok</a>}
              </div>
            </div>
          )}

          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-[56px] items-center justify-center gap-3 bg-forest px-6 text-[0.74rem] uppercase tracking-[0.18em] text-ivory transition-colors hover:bg-forest-deep"
            >
              <MessageCircle className="h-4 w-4" /> Message us on WhatsApp
            </a>
          )}
        </aside>
      </section>
    </>
  );
}