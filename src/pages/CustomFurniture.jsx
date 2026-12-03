import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/site/PageHeader';
import SheetSelect from '@/components/site/SheetSelect';
import CostEstimator from '@/components/custom/CostEstimator';
import { useSiteSettings } from '@/lib/SiteSettingsContext';
import { formatUGX } from '@/lib/format';

const PROJECT_TYPES = [
  'Single furniture piece',
  'Full room fit-out',
  'Fitted wardrobes or storage',
  'Kitchen cabinetry',
  'Office or commercial fit-out',
  'Something else',
];

const MATERIALS = ['Mahogany', 'Teak', 'Walnut', 'Mvule', 'Pine', 'Not sure yet'];
const TIMELINES = ['As soon as possible', 'Within a month', 'In 2–3 months', 'Just planning'];

const buildRef = () =>
  `CR-${(crypto.randomUUID?.() || String(Math.random())).replace(/-/g, '').slice(0, 6).toUpperCase()}`;

export default function CustomFurniture() {
  const [params] = useSearchParams();
  const settings = useSiteSettings();
  const whatsapp = (settings.whatsapp || '').replace(/[^0-9]/g, '');

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    project_type: PROJECT_TYPES[0],
    room: '',
    dimensions: '',
    materials: '',
    finishes: '',
    budget_ugx: '',
    timeline: TIMELINES[0],
    description: params.get('product') ? `I would like a custom version of the ${params.get('product')}.` : '',
    delivery_city: '',
  });
  const [photos, setPhotos] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState({});
  const [uploadError, setUploadError] = useState('');
  const [status, setStatus] = useState('idle');
  const [reference, setReference] = useState('');

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const setField = (field) => (value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || []).slice(0, 4 - photos.length);
    event.target.value = '';
    if (!files.length) return;
    setUploadError('');
    setUploading(true);
    try {
      const uploaded = [];
      for (const file of files) {
        if (file.size > 8 * 1024 * 1024) {
          setUploadError('Each photograph must be under 8 MB.');
          continue;
        }
        const result = await base44.integrations.Core.UploadPrivateFile({ file });
        if (result?.file_uri) uploaded.push({ uri: result.file_uri, name: file.name });
      }
      setPhotos((current) => [...current, ...uploaded].slice(0, 4));
    } catch {
      setUploadError('That photograph could not be uploaded. Try a smaller image or send it on WhatsApp.');
    } finally {
      setUploading(false);
    }
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your name';
    if (!/^[0-9+\s()-]{7,20}$/.test(form.phone.trim())) next.phone = 'Enter a phone number we can reach you on';
    if (form.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) next.email = 'Enter a valid email address';
    if (form.description.trim().length < 20) next.description = 'Tell us a little more about what you need (at least a sentence)';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    setUploadError('');
    if (!validate()) return;
    setStatus('sending');
    const requestRef = buildRef();
    try {
      await base44.entities.CustomRequest.create({
        request_ref: requestRef,
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        project_type: form.project_type,
        room: form.room.trim(),
        dimensions: form.dimensions.trim(),
        materials: form.materials,
        finishes: form.finishes,
        budget_ugx: form.budget_ugx ? Number(form.budget_ugx) : undefined,
        timeline: form.timeline,
        description: form.description.trim(),
        delivery_city: form.delivery_city.trim(),
        file_uris: photos.map((photo) => photo.uri),
        status: 'new',
      });
      setReference(requestRef);
      setStatus('sent');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setStatus('error');
      setUploadError('We could not send your request. Please try again, or message us on WhatsApp.');
    }
  };

  if (status === 'sent') {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24">
        <p className="label-caps text-wood">Request {reference}</p>
        <h1 className="mt-4 font-display text-4xl text-forest">Your commission is with the workshop</h1>
        <p className="mt-4 text-sm leading-relaxed text-forest/60">
          Thank you — our team will review your requirements and come back with questions, material options
          and a written quotation in Uganda Shillings. Keep this reference for your records.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello Woodline, I sent a custom furniture request (${reference}).`)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-12 items-center bg-forest px-6 text-[0.72rem] uppercase tracking-[0.18em] text-ivory"
            >
              Continue on WhatsApp
            </a>
          )}
          <Link to="/portfolio" className="inline-flex min-h-12 items-center border border-forest/25 px-6 text-[0.72rem] uppercase tracking-[0.18em] text-forest">
            See completed work
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Custom furniture"
        title="Designed around your room, built by hand"
        description="Share your dimensions, preferred timber and budget. We reply with options and a written quotation before any work begins."
      />

      <CostEstimator />

      <section className="mx-auto grid max-w-[1400px] gap-12 px-6 py-14 lg:grid-cols-[1.4fr_0.6fr] lg:px-10 lg:py-20">
        <form onSubmit={submit} className="space-y-8" noValidate>
          <fieldset className="space-y-4">
            <legend className="label-caps text-wood">About you</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Full name" value={form.name} onChange={update('name')} error={errors.name} />
              <Input label="Phone (WhatsApp)" value={form.phone} onChange={update('phone')} error={errors.phone} placeholder="+256 …" />
              <Input label="Email (optional)" value={form.email} onChange={update('email')} error={errors.email} type="email" />
              <Input label="Delivery city / town" value={form.delivery_city} onChange={update('delivery_city')} />
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="label-caps text-wood">The project</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Project type" value={form.project_type} onChange={setField('project_type')} options={PROJECT_TYPES} />
              <Input label="Room / space" value={form.room} onChange={update('room')} placeholder="Living room, master bedroom…" />
              <Input label="Dimensions (W × D × H)" value={form.dimensions} onChange={update('dimensions')} placeholder="e.g. 180 × 90 × 76 cm" />
              <Select label="Preferred material" value={form.materials} onChange={setField('materials')} options={['Select…', ...MATERIALS]} />
              <Input label="Preferred finish" value={form.finishes} onChange={update('finishes')} placeholder="Matte oil, satin lacquer, natural…" />
              <Input label="Budget (UGX)" value={form.budget_ugx} onChange={update('budget_ugx')} inputMode="numeric" placeholder="Optional" />
              <Select label="Timeline" value={form.timeline} onChange={setField('timeline')} options={TIMELINES} />
              <div className="sm:col-span-2">
                <label className="block">
                  <span className="field-label">What do you need?</span>
                  <textarea
                    value={form.description}
                    onChange={update('description')}
                    rows={5}
                    placeholder="Describe the piece, the room, how it will be used, and anything you have seen that you like."
                    className="mt-2 w-full resize-none border border-wood/35 bg-white/70 px-4 py-3 text-sm text-forest placeholder:text-forest/30 focus:border-forest/55 focus:outline-none"
                  />
                </label>
                {errors.description && <p className="mt-1.5 text-[0.72rem] text-destructive">{errors.description}</p>}
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend className="label-caps text-wood">Reference photographs</legend>
            <p className="mt-2 text-[0.75rem] text-forest/50">
              Up to four images, stored privately and only visible to the Woodline team. Helpful for
              dimensions, finishes or a piece you have seen elsewhere.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {photos.map((photo) => (
                <div key={photo.uri} className="flex items-center gap-2 border border-wood/25 bg-white/60 px-3 py-2 text-[0.72rem] text-forest/70">
                  <span className="max-w-[12rem] truncate">{photo.name}</span>
                  <button
                    type="button"
                    onClick={() => setPhotos((current) => current.filter((item) => item.uri !== photo.uri))}
                    aria-label={`Remove ${photo.name}`}
                    className="text-forest/40 hover:text-destructive"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {photos.length < 4 && (
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 border border-dashed border-wood/40 px-4 text-[0.7rem] uppercase tracking-[0.16em] text-forest/60 hover:border-forest/50 hover:text-forest">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                  {uploading ? 'Uploading…' : 'Add photograph'}
                  <input type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" disabled={uploading} />
                </label>
              )}
            </div>
            {uploadError && <p className="mt-3 text-[0.75rem] text-destructive">{uploadError}</p>}
          </fieldset>

          <button
            type="submit"
            disabled={status === 'sending' || uploading}
            className="flex min-h-[54px] w-full items-center justify-center bg-forest px-6 text-[0.74rem] uppercase tracking-[0.18em] text-ivory transition-colors hover:bg-forest-deep disabled:bg-charcoal/40 sm:w-auto sm:px-10"
          >
            {status === 'sending' ? 'Sending request…' : 'Request a quotation'}
          </button>
        </form>

        <aside className="h-fit space-y-5 border border-wood/25 bg-ivory-deep/40 p-6 text-sm leading-relaxed text-forest/60 lg:sticky lg:top-36">
          <div>
            <p className="label-caps text-wood">What happens next</p>
            <ol className="mt-3 space-y-3 text-[0.83rem]">
              <li>1. We review your request and may ask a few questions.</li>
              <li>2. You receive a written quotation with materials and timing.</li>
              <li>3. A deposit is agreed, then the piece is built.</li>
              <li>4. We deliver and fit it, then check it with you.</li>
            </ol>
          </div>
          <div className="border-t border-wood/25 pt-4">
            <p className="label-caps text-wood">Budget guide</p>
            <p className="mt-2 text-[0.83rem]">
              Custom work is priced on timber, size and detail. A honest quotation is only possible once we
              know the piece — send dimensions or a photograph and we will be specific.
            </p>
          </div>
          {settings.phone && (
            <div className="border-t border-wood/25 pt-4 text-[0.83rem]">
              <p className="label-caps text-wood">Prefer to talk?</p>
              <a href={`tel:${settings.phone}`} className="mt-2 block text-forest hover:underline">{settings.phone}</a>
            </div>
          )}
          <p className="text-[0.72rem] text-forest/40">
            Sample budgets on product pages start from {formatUGX(1000000)}; final pricing is always quoted
            in writing.
          </p>
        </aside>
      </section>
    </>
  );
}

function Input({ label, error, ...props }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <input
        {...props}
        className="mt-2 min-h-12 w-full border border-wood/35 bg-white/70 px-4 text-sm text-forest placeholder:text-forest/30 focus:border-forest/55 focus:outline-none"
      />
      {error && <span className="mt-1.5 block text-[0.72rem] text-destructive">{error}</span>}
    </label>
  );
}

function Select({ label, options, value, onChange }) {
  return (
    <div className="block">
      <span className="field-label">{label}</span>
      <div className="mt-2">
        <SheetSelect value={value} onChange={onChange} options={options} label={label} ariaLabel={label} />
      </div>
    </div>
  );
}