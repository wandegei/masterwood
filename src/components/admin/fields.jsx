import { useState } from 'react';
import { Loader2, Plus, Trash2, Upload } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Image } from '@/components/ui/image';

export function AdminField({ label, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[0.68rem] text-forest/40">{hint}</span>}
    </label>
  );
}

const INPUT =
  'mt-2 min-h-11 w-full border border-wood/30 bg-white px-3 text-sm text-forest placeholder:text-forest/30 focus:border-forest/60 focus:outline-none';

export function AdminInput({ className = '', ...props }) {
  return <input {...props} className={`${INPUT} ${className}`} />;
}

export function AdminTextarea({ className = '', ...props }) {
  return <textarea {...props} className={`${INPUT} resize-y py-2.5 ${className}`} />;
}

export function AdminSelect({ options = [], className = '', ...props }) {
  return (
    <select {...props} className={`${INPUT} ${className}`}>
      {options.map((option) => {
        const value = typeof option === 'string' ? option : option.value;
        const label = typeof option === 'string' ? option : option.label;
        return (
          <option key={value} value={value}>{label}</option>
        );
      })}
    </select>
  );
}

export function AdminToggle({ label, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm text-forest">
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-[#24372E]"
      />
      {label}
    </label>
  );
}

export function AdminImageList({ label, value = [], onChange, hint, bucket = 'product-images' }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const addFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError('Images must be under 6 MB.');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const result = await base44.integrations.Core.UploadPublicFile({ file, bucket });
      if (result?.file_url) onChange([...value, result.file_url]);
    } catch {
      setError('Upload failed — paste an image link instead.');
    } finally {
      setUploading(false);
    }
  };

  const setAt = (index, url) => {
    const next = [...value];
    next[index] = url;
    onChange(next);
  };

  return (
    <div>
      <span className="field-label">{label}</span>
      <div className="mt-2 space-y-2">
        {value.map((url, index) => (
          <div key={index} className="flex items-center gap-2">
            <div className="h-11 w-11 shrink-0 overflow-hidden border border-wood/25 bg-ivory">
              {url ? <Image src={url} alt="" fittingType="fill" className="h-full w-full object-cover" /> : null}
            </div>
            <input value={url} onChange={(event) => setAt(index, event.target.value)} placeholder="https://…" className={INPUT} />
            <button
              type="button"
              onClick={() => onChange(value.filter((_, i) => i !== index))}
              aria-label="Remove image"
              className="flex h-11 w-11 shrink-0 items-center justify-center border border-wood/25 text-forest/50 hover:border-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onChange([...value, ''])}
          className="inline-flex min-h-9 items-center gap-1.5 border border-wood/30 px-3 text-[0.68rem] uppercase tracking-[0.14em] text-forest/70 hover:border-forest/50"
        >
          <Plus className="h-3.5 w-3.5" /> Add link
        </button>
        <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 border border-wood/30 px-3 text-[0.68rem] uppercase tracking-[0.14em] text-forest/70 hover:border-forest/50">
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          {uploading ? 'Uploading…' : 'Upload'}
          <input type="file" accept="image/*" onChange={addFile} className="hidden" disabled={uploading} />
        </label>
        <span className="text-[0.66rem] text-forest/35">Uploads are stored publicly — anyone with the link can open them.</span>
      </div>
      {hint && <p className="mt-1 text-[0.68rem] text-forest/40">{hint}</p>}
      {error && <p className="mt-1 text-[0.7rem] text-destructive">{error}</p>}
    </div>
  );
}

export function AdminSection({ title, description, children, aside }) {
  return (
    <section className="border border-wood/25 bg-white/60 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl text-forest">{title}</h2>
          {description && <p className="mt-1 max-w-xl text-[0.8rem] leading-relaxed text-forest/50">{description}</p>}
        </div>
        {aside}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}