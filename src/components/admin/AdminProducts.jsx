import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Image } from '@/components/ui/image';
import { AdminField, AdminImageList, AdminInput, AdminSection, AdminSelect, AdminTextarea, AdminToggle } from './fields';
import { AVAILABILITY, formatUGX, slugify } from '@/lib/format';

const EMPTY = {
  name: '', slug: '', category: '', description: '', materials: '', dimensions: '',
  finishes: '', price_ugx: '', compare_at_price_ugx: '', images: [],
  availability: 'in_stock', lead_time: '', sku: '', custom_options: '',
  featured: false, active: true, quote_only: false, sort_order: 0,
};

const toForm = (product = {}) => ({
  ...EMPTY,
  ...product,
  price_ugx: product.price_ugx ?? '',
  compare_at_price_ugx: product.compare_at_price_ugx ?? '',
  finishes: Array.isArray(product.finishes) ? product.finishes.join(', ') : (product.finishes || ''),
  images: Array.isArray(product.images) ? product.images : [],
});

export default function AdminProducts({ categories = [] }) {
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [message, setMessage] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await base44.entities.Product.list({ sort: 'sort_order', limit: 200 });
      setProducts(Array.isArray(rows) ? rows : rows?.items || []);
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'Products could not be loaded. Please refresh and try again.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openNew = () => {
    setMessage(null);
    setEditing(toForm({ category: categories[0]?.name || '', sort_order: products.length }));
  };

  const openEdit = (product) => {
    setMessage(null);
    setEditing(toForm(product));
  };

  const update = (key, value) => setEditing((current) => ({ ...current, [key]: value }));

  const save = async (event) => {
    event.preventDefault();
    if (!editing || saving) return;
    const name = String(editing.name || '').trim();
    const price = Number(editing.price_ugx);
    const comparePrice = editing.compare_at_price_ugx === '' ? null : Number(editing.compare_at_price_ugx);

    if (!name) {
      setMessage({ type: 'error', text: 'Enter a product name before saving.' });
      return;
    }
    if (!editing.quote_only && (!Number.isFinite(price) || price <= 0)) {
      setMessage({ type: 'error', text: 'Enter a selling price greater than zero, or select quote-only pricing.' });
      return;
    }
    if (!editing.quote_only && comparePrice !== null && (!Number.isFinite(comparePrice) || comparePrice < price)) {
      setMessage({ type: 'error', text: 'The compare-at price must be greater than or equal to the selling price.' });
      return;
    }
    const slug = String(editing.slug || '').trim() || slugify(name);
    if (!slug) {
      setMessage({ type: 'error', text: 'Enter a valid product name or URL slug.' });
      return;
    }

    const payload = {
      name, slug, category: editing.category || null,
      description: String(editing.description || '').trim(),
      materials: String(editing.materials || '').trim(),
      dimensions: String(editing.dimensions || '').trim(),
      finishes: String(editing.finishes || '').split(',').map((item) => item.trim()).filter(Boolean),
      price_ugx: editing.quote_only ? 0 : price,
      compare_at_price_ugx: editing.quote_only ? null : comparePrice,
      images: (editing.images || []).map((url) => String(url || '').trim()).filter(Boolean),
      availability: editing.availability || 'made_to_order',
      lead_time: String(editing.lead_time || '').trim(),
      sku: String(editing.sku || '').trim(),
      custom_options: String(editing.custom_options || '').trim(),
      quote_only: Boolean(editing.quote_only),
      featured: Boolean(editing.featured),
      active: Boolean(editing.active),
      sort_order: Number(editing.sort_order) || 0,
    };

    setSaving(true);
    setMessage(null);
    try {
      if (editing.id) await base44.entities.Product.update(editing.id, payload);
      else await base44.entities.Product.create(payload);
      setEditing(null);
      setMessage({ type: 'success', text: 'Product saved successfully.' });
      await load();
    } catch (error) {
      const detail = error?.code === '23505'
        ? 'That URL slug is already in use. Choose a different slug.'
        : (error?.message || 'Please check your connection and admin access, then try again.');
      setMessage({ type: 'error', text: `Product could not be saved. ${detail}` });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (product) => {
    if (!window.confirm(`Delete “${product.name}”? This permanently removes the product record. This action cannot be undone.`)) return;
    setDeletingId(product.id);
    setMessage(null);
    try {
      await base44.entities.Product.delete(product.id);
      setProducts((current) => current.filter((item) => item.id !== product.id));
      setMessage({ type: 'success', text: 'Product deleted.' });
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'That product could not be deleted. Please try again.' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AdminSection
      title="Products"
      description="Manage the furniture shown in your shop. Prices are in Uganda Shillings (UGX). Save a product as hidden while you prepare it, then make it visible when it is ready."
      aside={
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={load} disabled={loading} className="inline-flex min-h-10 items-center gap-2 border border-forest/25 px-3 text-[0.68rem] uppercase tracking-[0.12em] text-forest hover:border-forest disabled:opacity-50">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button type="button" onClick={openNew} className="inline-flex min-h-10 items-center gap-2 bg-forest px-4 text-[0.68rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep">
            <Plus className="h-3.5 w-3.5" /> New product
          </button>
        </div>
      }
    >
      {message && (
        <div role="status" className={`mb-4 flex items-start gap-2 border px-4 py-3 text-[0.78rem] ${message.type === 'error' ? 'border-red-300 bg-red-50 text-red-800' : 'border-forest/20 bg-forest/5 text-forest'}`}>
          {message.type === 'error' ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      {editing && (
        <form onSubmit={save} className="mb-8 border border-forest/20 bg-ivory/70 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl text-forest">{editing.id ? 'Edit product' : 'Add a product'}</h3>
              <p className="mt-1 text-xs text-forest/50">Fields marked * are required.</p>
            </div>
            <button type="button" onClick={() => setEditing(null)} aria-label="Close form" className="text-forest/40 hover:text-forest"><X className="h-4 w-4" /></button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <AdminField label="Product name *">
              <AdminInput required maxLength={120} value={editing.name} onChange={(e) => update('name', e.target.value)} placeholder="e.g. Solid mahogany dining table" />
            </AdminField>
            <AdminField label="URL slug" hint="Leave blank to generate automatically from the product name.">
              <AdminInput value={editing.slug || ''} onChange={(e) => update('slug', e.target.value)} placeholder={slugify(editing.name)} />
            </AdminField>
            <AdminField label="Category">
              <AdminSelect value={editing.category || ''} onChange={(e) => update('category', e.target.value)} options={[{ value: '', label: 'Uncategorised' }, ...categories.map((item) => ({ value: item.name, label: item.name }))]} />
            </AdminField>
            <div className="sm:col-span-2">
              <AdminToggle label="Quote-only product (no fixed price)" checked={Boolean(editing.quote_only)} onChange={(quote_only) => update('quote_only', quote_only)} />
              <p className="mt-1 text-[0.7rem] text-forest/50">Customers will see “Price on request” and a quotation form instead of a purchase button.</p>
            </div>
            {!editing.quote_only && (
              <AdminField label="Selling price (UGX) *">
                <AdminInput required type="number" min="1" step="1" value={editing.price_ugx} onChange={(e) => update('price_ugx', e.target.value)} placeholder="e.g. 850000" />
              </AdminField>
            )}
            <AdminField label="Compare-at price (UGX)" hint="Optional original price. Must not be lower than the selling price.">
              <AdminInput type="number" min="0" step="1" value={editing.compare_at_price_ugx || ''} onChange={(e) => update('compare_at_price_ugx', e.target.value)} placeholder="Optional" />
            </AdminField>
            <AdminField label="Availability">
              <AdminSelect value={editing.availability} onChange={(e) => update('availability', e.target.value)} options={Object.entries(AVAILABILITY).map(([value, meta]) => ({ value, label: meta.label }))} />
            </AdminField>
            <AdminField label="Materials">
              <AdminInput value={editing.materials || ''} onChange={(e) => update('materials', e.target.value)} placeholder="e.g. Solid mahogany" />
            </AdminField>
            <AdminField label="Dimensions">
              <AdminInput value={editing.dimensions || ''} onChange={(e) => update('dimensions', e.target.value)} placeholder="e.g. 180 × 90 × 76 cm" />
            </AdminField>
            <AdminField label="Lead time">
              <AdminInput value={editing.lead_time || ''} onChange={(e) => update('lead_time', e.target.value)} placeholder="e.g. 2–3 weeks" />
            </AdminField>
            <AdminField label="Reference / SKU">
              <AdminInput value={editing.sku || ''} onChange={(e) => update('sku', e.target.value)} />
            </AdminField>
            <AdminField label="Finish options" hint="Separate each option with a comma." className="sm:col-span-2">
              <AdminInput value={editing.finishes || ''} onChange={(e) => update('finishes', e.target.value)} placeholder="Natural oil, Walnut stain, Ebony" />
            </AdminField>
            <AdminField label="Description" className="sm:col-span-2">
              <AdminTextarea rows={4} maxLength={5000} value={editing.description || ''} onChange={(e) => update('description', e.target.value)} />
            </AdminField>
            <AdminField label="Customisation notes" className="sm:col-span-2">
              <AdminTextarea rows={2} maxLength={2000} value={editing.custom_options || ''} onChange={(e) => update('custom_options', e.target.value)} />
            </AdminField>
            <div className="sm:col-span-2">
              <AdminImageList label="Product photographs" value={editing.images || []} onChange={(images) => update('images', images)} hint="The first photograph is used as the main shop image. Upload clear, well-lit product photos." />
            </div>
            <AdminField label="Display order" hint="Smaller numbers appear first.">
              <AdminInput type="number" step="1" value={editing.sort_order ?? 0} onChange={(e) => update('sort_order', e.target.value)} />
            </AdminField>
            <div className="flex flex-wrap items-end gap-6 pb-2">
              <AdminToggle label="Visible in shop" checked={editing.active} onChange={(active) => update('active', active)} />
              <AdminToggle label="Featured product" checked={editing.featured} onChange={(featured) => update('featured', featured)} />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center gap-2 bg-forest px-6 text-[0.7rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep disabled:cursor-not-allowed disabled:opacity-60">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}{saving ? 'Saving…' : 'Save product'}
            </button>
            <button type="button" disabled={saving} onClick={() => setEditing(null)} className="min-h-11 border border-forest/25 px-6 text-[0.7rem] uppercase tracking-[0.16em] text-forest disabled:opacity-50">Cancel</button>
          </div>
        </form>
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-forest/50">
        <span>{products.length} product{products.length === 1 ? '' : 's'} in your catalogue</span>
        <span>Hidden products are not shown in the public shop.</span>
      </div>
      <div className="divide-y divide-wood/15 border-y border-wood/20">
        {loading && !products.length ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-forest/50"><Loader2 className="h-4 w-4 animate-spin" /> Loading products…</div>
        ) : products.map((product) => (
          <div key={product.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
            <div className="h-16 w-16 shrink-0 overflow-hidden border border-wood/10 bg-ivory">
              {product.images?.[0] ? <Image src={product.images[0]} alt={product.name} fittingType="fill" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[0.6rem] text-forest/35">No photo</div>}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-forest">{product.name}</p>
              <p className="mt-0.5 text-[0.7rem] text-forest/45">{[product.category || 'Uncategorised', AVAILABILITY[product.availability]?.label || product.availability, product.active === false ? 'Hidden' : 'Visible', product.quote_only ? 'Quote only' : null, product.featured ? 'Featured' : null].filter(Boolean).join(' · ')}</p>
            </div>
            <p className="text-sm text-forest/80 sm:w-36 sm:text-right">{product.quote_only ? 'Price on request' : formatUGX(product.price_ugx)}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => openEdit(product)} aria-label={`Edit ${product.name}`} className="flex h-9 w-9 items-center justify-center border border-wood/25 text-forest/60 hover:border-forest hover:text-forest"><Pencil className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => remove(product)} disabled={deletingId === product.id} aria-label={`Delete ${product.name}`} className="flex h-9 w-9 items-center justify-center border border-wood/25 text-forest/40 hover:border-destructive hover:text-destructive disabled:opacity-40">{deletingId === product.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}</button>
            </div>
          </div>
        ))}
        {!loading && !products.length && <div className="py-10 text-center"><p className="text-sm text-forest/60">No products yet.</p><p className="mt-1 text-xs text-forest/40">Select “New product” to add the first item to your catalogue.</p></div>}
      </div>
    </AdminSection>
  );
}
