import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { AdminField, AdminInput, AdminSection, AdminTextarea } from './fields';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);

const SECTIONS = [
  {
    title: 'Contact details',
    fields: [
      { key: 'phone', label: 'Telephone' },
      { key: 'whatsapp', label: 'WhatsApp number', hint: 'Include the country code, e.g. 256 7xx xxx xxx' },
      { key: 'email', label: 'Email' },
      { key: 'address', label: 'Showroom / workshop address' },
      { key: 'hours', label: 'Opening hours' },
      { key: 'instagram', label: 'Instagram URL' },
      { key: 'facebook', label: 'Facebook URL' },
      { key: 'tiktok', label: 'TikTok URL' },
    ],
  },
  {
    title: 'Payments',
    fields: [
      { key: 'momo_number', label: 'MTN Mobile Money number' },
      { key: 'momo_name', label: 'MTN account name' },
      { key: 'airtel_number', label: 'Airtel Money number' },
      { key: 'airtel_name', label: 'Airtel account name' },
      { key: 'bank_details', label: 'Bank transfer details', textarea: true },
      { key: 'payment_note', label: 'Payment note shown to customers', textarea: true },
    ],
  },
  {
    title: 'Delivery',
    fields: [
      { key: 'delivery_fee_ugx', label: 'Standard delivery fee (UGX)', number: true },
      { key: 'free_delivery_threshold_ugx', label: 'Free delivery above (UGX)', number: true },
      { key: 'delivery_note', label: 'Delivery note shown at checkout and on product pages', textarea: true },
    ],
  },
  {
    title: 'Policies',
    fields: [
      { key: 'policy_delivery', label: 'Delivery policy', textarea: true },
      { key: 'policy_returns', label: 'Returns policy', textarea: true },
      { key: 'policy_refunds', label: 'Refund policy', textarea: true },
      { key: 'policy_warranty', label: 'Warranty policy', textarea: true },
      { key: 'policy_privacy', label: 'Privacy policy', textarea: true },
      { key: 'policy_terms', label: 'Terms of service', textarea: true },
    ],
  },
];

export default function AdminSettings() {
  const [form, setForm] = useState(null);
  const [recordId, setRecordId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    base44.entities.SiteSettings.list('-updated_date', 1)
      .then((result) => {
        const record = asArray(result)[0];
        if (record) {
          setRecordId(record.id);
          setForm(record);
        } else {
          setForm({ business_name: 'Woodline Interiors', faqs: [] });
        }
      })
      .catch(() => setForm({ business_name: 'Woodline Interiors', faqs: [] }));
  }, []);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    const payload = { ...form };
    delete payload.id;
    delete payload.created_date;
    delete payload.updated_date;
    delete payload.created_by_id;
    payload.delivery_fee_ugx = Number(payload.delivery_fee_ugx) || 0;
    payload.free_delivery_threshold_ugx = Number(payload.free_delivery_threshold_ugx) || 0;
    try {
      if (recordId) await base44.entities.SiteSettings.update(recordId, payload);
      else {
        const created = await base44.entities.SiteSettings.create(payload);
        setRecordId(created.id);
      }
      setMessage('Business details saved. They appear across the website immediately.');
    } catch {
      setMessage('Those details could not be saved. Check that you are signed in as an admin.');
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <p className="text-sm text-forest/50">Loading business details…</p>;

  const faqs = Array.isArray(form.faqs) ? form.faqs : [];
  const setFaq = (index, key, value) => {
    const next = [...faqs];
    next[index] = { ...next[index], [key]: value };
    update('faqs', next);
  };

  return (
    <form onSubmit={save} className="space-y-5">
      {message && <p className="border border-forest/20 bg-forest/5 px-4 py-2.5 text-[0.8rem] text-forest">{message}</p>}

      {SECTIONS.map((section) => (
        <AdminSection key={section.title} title={section.title}>
          <div className="grid gap-4 sm:grid-cols-2">
            {section.fields.map((field) => (
              <AdminField key={field.key} label={field.label} hint={field.hint} className={field.textarea ? 'sm:col-span-2' : ''}>
                {field.textarea ? (
                  <AdminTextarea rows={4} value={form[field.key] || ''} onChange={(event) => update(field.key, event.target.value)} />
                ) : (
                  <AdminInput
                    type={field.number ? 'number' : 'text'}
                    value={form[field.key] ?? ''}
                    onChange={(event) => update(field.key, field.number ? event.target.value : event.target.value)}
                  />
                )}
              </AdminField>
            ))}
          </div>
        </AdminSection>
      ))}

      <AdminSection title="FAQs" description="Shown on the policies page. Keep answers plain and honest.">
        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <div key={index} className="border border-wood/20 bg-ivory/50 p-4">
              <div className="flex items-start gap-3">
                <div className="flex-1 space-y-3">
                  <AdminField label={`Question ${index + 1}`}>
                    <AdminInput value={faq.question || ''} onChange={(event) => setFaq(index, 'question', event.target.value)} />
                  </AdminField>
                  <AdminField label="Answer">
                    <AdminTextarea rows={3} value={faq.answer || ''} onChange={(event) => setFaq(index, 'answer', event.target.value)} />
                  </AdminField>
                </div>
                <button type="button" onClick={() => update('faqs', faqs.filter((_, i) => i !== index))} aria-label="Remove FAQ" className="mt-1 flex h-9 w-9 items-center justify-center border border-wood/25 text-forest/40 hover:border-destructive hover:text-destructive">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          <button type="button" onClick={() => update('faqs', [...faqs, { question: '', answer: '' }])} className="inline-flex min-h-10 items-center gap-2 border border-wood/30 px-4 text-[0.68rem] uppercase tracking-[0.14em] text-forest/70 hover:border-forest/50">
            <Plus className="h-3.5 w-3.5" /> Add FAQ
          </button>
        </div>
      </AdminSection>

      <button type="submit" disabled={saving} className="min-h-12 bg-forest px-8 text-[0.72rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep disabled:bg-charcoal/40">
        {saving ? 'Saving…' : 'Save business details'}
      </button>
    </form>
  );
}