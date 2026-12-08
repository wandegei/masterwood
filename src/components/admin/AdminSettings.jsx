import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { AdminField, AdminInput, AdminSection, AdminTextarea } from './fields';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);

const SECTIONS = [
  {
    title: 'Brand identity',
    description: 'The business name and short introduction displayed around the website.',
    fields: [
      { key: 'business_name', label: 'Business name', required: true },
      { key: 'tagline', label: 'Tagline', hint: 'A short phrase that describes your business.' },
    ],
  },
  {
    title: 'Contact details',
    description: 'How customers can reach or visit the workshop.',
    fields: [
      { key: 'phone', label: 'Telephone', type: 'tel' },
      { key: 'whatsapp', label: 'WhatsApp number', type: 'tel', hint: 'Include the country code, e.g. +256 7xx xxx xxx' },
      { key: 'email', label: 'Public contact email', type: 'email' },
      { key: 'address', label: 'Showroom / workshop address' },
      { key: 'hours', label: 'Opening hours', textarea: true },
    ],
  },
  {
    title: 'Social media',
    description: 'Paste full public profile links, including https://.',
    fields: [
      { key: 'instagram', label: 'Instagram URL', type: 'url' },
      { key: 'facebook', label: 'Facebook URL', type: 'url' },
      { key: 'tiktok', label: 'TikTok URL', type: 'url' },
    ],
  },
  {
    title: 'Payments',
    description: 'Payment instructions shown to customers. Check every number and account name before saving.',
    fields: [
      { key: 'momo_number', label: 'MTN Mobile Money number', type: 'tel' },
      { key: 'momo_name', label: 'MTN account name' },
      { key: 'airtel_number', label: 'Airtel Money number', type: 'tel' },
      { key: 'airtel_name', label: 'Airtel account name' },
      { key: 'bank_details', label: 'Bank transfer details', textarea: true },
      { key: 'payment_note', label: 'Payment note shown to customers', textarea: true },
    ],
  },
  {
    title: 'Delivery',
    description: 'These amounts are in Uganda shillings (UGX).',
    fields: [
      { key: 'delivery_fee_ugx', label: 'Standard delivery fee (UGX)', number: true },
      { key: 'free_delivery_threshold_ugx', label: 'Free delivery above (UGX)', number: true },
      { key: 'delivery_note', label: 'Delivery note shown at checkout and on product pages', textarea: true },
    ],
  },
  {
    title: 'Policies',
    description: 'Keep customer-facing policies accurate and clear.',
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

const EMPTY_FORM = { business_name: 'Woodline Interiors', tagline: '', faqs: [] };

export default function AdminSettings() {
  const [form, setForm] = useState(null);
  const [recordId, setRecordId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const result = await base44.entities.SiteSettings.list('-updated_date', 1);
      const record = asArray(result)[0];
      setRecordId(record?.id || null);
      setForm(record ? { ...EMPTY_FORM, ...record, faqs: Array.isArray(record.faqs) ? record.faqs : [] } : { ...EMPTY_FORM });
    } catch (loadError) {
      setError(loadError?.message || 'Business details could not be loaded. Please try again.');
      setForm((current) => current || { ...EMPTY_FORM });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setMessage('');
  };

  const save = async (event) => {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    setMessage('');
    setError('');

    const businessName = String(form.business_name || '').trim();
    if (!businessName) {
      setError('Please enter the business name.');
      setSaving(false);
      return;
    }

    for (const field of SECTIONS.flatMap((section) => section.fields).filter((item) => item.type === 'url')) {
      const value = String(form[field.key] || '').trim();
      if (value && !/^https?:\/\//i.test(value)) {
        setError(`${field.label} must start with https:// or http://.`);
        setSaving(false);
        return;
      }
    }

    for (const field of SECTIONS.flatMap((section) => section.fields).filter((item) => item.number)) {
      const value = form[field.key];
      if (value !== '' && value != null && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
        setError(`${field.label} must be a non-negative number.`);
        setSaving(false);
        return;
      }
    }

    const faqs = (Array.isArray(form.faqs) ? form.faqs : []).map((faq) => ({
      question: String(faq.question || '').trim(),
      answer: String(faq.answer || '').trim(),
    }));
    if (faqs.some((faq) => !faq.question || !faq.answer)) {
      setError('Please complete both the question and answer for every FAQ, or remove the unfinished FAQ.');
      setSaving(false);
      return;
    }

    const payload = { ...form, business_name: businessName, faqs };
    // The compatibility client adds these aliases when reading rows; they are not database columns.
    ['id', 'created_date', 'updated_date', 'created_at', 'updated_at', 'created_by_id'].forEach((key) => delete payload[key]);
    payload.delivery_fee_ugx = Number(payload.delivery_fee_ugx) || 0;
    payload.free_delivery_threshold_ugx = Number(payload.free_delivery_threshold_ugx) || 0;

    try {
      if (recordId) {
        await base44.entities.SiteSettings.update(recordId, payload);
      } else {
        const created = await base44.entities.SiteSettings.create(payload);
        setRecordId(created.id);
      }
      await load();
      setMessage('Business details saved and reloaded successfully.');
    } catch (saveError) {
      setError(saveError?.message || 'Business details could not be saved. Please check your admin access and try again.');
    } finally {
      setSaving(false);
    }
  };

  const faqs = Array.isArray(form?.faqs) ? form.faqs : [];
  const setFaq = (index, key, value) => {
    const next = [...faqs];
    next[index] = { ...next[index], [key]: value };
    update('faqs', next);
  };

  if (loading && !form) return <p className="py-8 text-sm text-forest/50">Loading business details…</p>;
  if (!form) return <p role="alert" className="text-sm text-red-700">{error || 'Business details are unavailable.'}</p>;

  return (
    <form onSubmit={save} className="space-y-5">
      {(message || error) && (
        <div role={error ? 'alert' : 'status'} className={`flex items-start gap-2 border px-4 py-3 text-[0.8rem] ${error ? 'border-red-200 bg-red-50 text-red-800' : 'border-forest/20 bg-forest/5 text-forest'}`}>
          {error ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{error || message}</span>
        </div>
      )}

      <AdminSection
        title="Business details"
        description="Manage the information customers see across the Woodline Interiors website."
        aside={
          <button type="button" onClick={load} disabled={loading || saving} className="inline-flex min-h-10 items-center gap-2 border border-forest/25 px-3 text-[0.68rem] uppercase tracking-[0.12em] text-forest hover:border-forest disabled:opacity-50">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Loading…' : 'Reload details'}
          </button>
        }
      >
        <p className="text-xs text-forest/45">Changes are published when you select Save business details. Existing settings are loaded from the current website record.</p>
      </AdminSection>

      {SECTIONS.map((section) => (
        <AdminSection key={section.title} title={section.title} description={section.description}>
          <div className="grid gap-4 sm:grid-cols-2">
            {section.fields.map((field) => (
              <AdminField key={field.key} label={field.label} hint={field.hint} className={field.textarea ? 'sm:col-span-2' : ''}>
                {field.textarea ? (
                  <AdminTextarea rows={4} value={form[field.key] || ''} onChange={(event) => update(field.key, event.target.value)} />
                ) : (
                  <AdminInput
                    type={field.number ? 'number' : field.type || 'text'}
                    min={field.number ? '0' : undefined}
                    step={field.number ? '1' : undefined}
                    value={form[field.key] ?? ''}
                    onChange={(event) => update(field.key, event.target.value)}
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

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={saving || loading} className="min-h-12 bg-forest px-8 text-[0.72rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep disabled:bg-charcoal/40">
          {saving ? 'Saving…' : 'Save business details'}
        </button>
        <span className="text-[0.7rem] text-forest/40">Only save after checking customer-facing contact and payment details.</span>
      </div>
    </form>
  );
}
