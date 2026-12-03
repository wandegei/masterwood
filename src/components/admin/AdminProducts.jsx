import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Image } from '@/components/ui/image';
import { AdminField, AdminImageList, AdminInput, AdminSection, AdminSelect, AdminTextarea, AdminToggle } from './fields';
import { AVAILABILITY, formatUGX, slugify } from '@/lib/format';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);

const EMPTY = {
  name: '',
  slug: '',
  category: '',
  description: '',
  materials: '',
  dimensions: '',
  finishes: '',
  price_ugx: '',
  compare_at_price_ugx: '',
  images: [],
  availability: 'in_stock',
  lead_time: '',
  sku: '',
  custom_options: '',
  featured: false,
  active: true,
  sort_order: 0,
};

export default function AdminProducts({ categories = [] }) {
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const load = () =>
    base44.entities.Product.list({ sort: 'sort_order', limit: 200 })
      .then((result) => setProducts(asArray(result)))
      .catch(() => setProducts([]));

  useEffect(() => {
    load();
  }, []);

  const openNew = () =>
    setEditing({ ...EMPTY, category: categories[0]?.name || '', sort_order: products.length });

  const openEdit = (product) =>
    setEditing({
      ...EMPTY,
      ...product,
      price_ugx: product.price_ugx ?? '',
      compare_at_price_ugx: product.compare_at_price_ugx ?? '',
      finishes: (product.finishes || []).join(', '),
      images: product.images || [],
    });

  const save = async (event) => {
    event.preventDefault();
    if (!editing.name.trim()) {
      setMessage('Give the product a name.');
      return;
    }
    setSaving(true);
    setMessage('');
    const payload = {
      name: editing.name.trim(),
      slug: editing.slug?.trim() || slugify(editing.name),
      category: editing.category,
      description: editing.description,
      materials: editing.materials,
      dimensions: editing.dimensions,
      finishes: String(editing.finishes || '').split(',').map((item) => item.trim()).filter(Boolean),
      price_ugx: Number(editing.price_ugx) || 0,
      compare_at_price_ugx: editing.compare_at_price_ugx ? Number(editing.compare_at_price_ugx) : undefined,
      images: (editing.images || []).filter(Boolean),
      availability: editing.availability,
      lead_time: editing.lead_time,
      sku: editing.sku,
      custom_options: editing.custom_options,
      featured: Boolean(editing.featured),
      active: Boolean(editing.active),
      sort_order: Number(editing.sort_order) || 0,
    };
    try {
      if (editing.id) await base44.entities.Product.update(editing.id, payload);
      else await base44.entities.Product.create(payload);
      setEditing(null);
      setMessage('Product saved.');
      load();
    } catch {
      setMessage('The product could not be saved. Check that you are signed in as an admin.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (product) => {
    if (!window.confirm(`Delete “${product.name}”? This cannot be undone.`)) return;
    try {
      await base44.entities.Product.delete(product.id);
      load();
      setMessage('Product deleted.');
    } catch {
      setMessage('That product could not be deleted.');
    }
  };

  return (
    <AdminSection
      title="Products"
      description="Prices are in Uganda Shillings. Items marked unavailable cannot be added to a bag."
      aside={
        <button type="button" onClick={openNew} className="inline-flex min-h-10 items-center gap-2 bg-forest px-4 text-[0.68rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep">
          <Plus className="h-3.5 w-3.5" /> New product
        </button>
      }
    >
      {message && <p className="mb-4 border border-forest/20 bg-forest/5 px-4 py-2.5 text-[0.78rem] text-forest">{message}</p>}

      {editing && (
        <form onSubmit={save} className="mb-8 border border-forest/20 bg-ivory/70 p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl text-forest">{editing.id ? 'Edit product' : 'New product'}</h3>
            <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="text-forest/40 hover:text-forest">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <AdminField label="Name">
              <AdminInput value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </AdminField>
            <AdminField label="URL slug" hint="Leave blank to generate from the name">
              <AdminInput value={editing.slug || ''} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} placeholder={slugify(editing.name)} />
            </AdminField>
            <AdminField label="Category">
              <AdminSelect
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                options={[{ value: '', label: 'Uncategorised' }, ...categories.map((item) => ({ value: item.name, label: item.name }))]}
              />
            </AdminField>
            <AdminField label="Price (UGX)">
              <AdminInput type="number" min="0" value={editing.price_ugx} onChange={(e) => setEditing({ ...editing, price_ugx: e.target.value })} />
            </AdminField>
            <AdminField label="Compare-at price (UGX)" hint="Optional — shown struck through">
              <AdminInput type="number" min="0" value={editing.compare_at_price_ugx || ''} onChange={(e) => setEditing({ ...editing, compare_at_price_ugx: e.target.value })} />
            </AdminField>
            <AdminField label="Availability">
              <AdminSelect
                value={editing.availability}
                onChange={(e) => setEditing({ ...editing, availability: e.target.value })}
                options={Object.entries(AVAILABILITY).map(([value, meta]) => ({ value, label: meta.label }))}
              />
            </AdminField>
            <AdminField label="Materials">
              <AdminInput value={editing.materials || ''} onChange={(e) => setEditing({ ...editing, materials: e.target.value })} placeholder="Solid mahogany · Satin finish" />
            </AdminField>
            <AdminField label="Dimensions">
              <AdminInput value={editing.dimensions || ''} onChange={(e) => setEditing({ ...editing, dimensions: e.target.value })} placeholder="180 × 90 × 76 cm" />
            </AdminField>
            <AdminField label="Lead time">
              <AdminInput value={editing.lead_time || ''} onChange={(e) => setEditing({ ...editing, lead_time: e.target.value })} placeholder="Built to order" />
            </AdminField>
            <AdminField label="Reference / SKU">
              <AdminInput value={editing.sku || ''} onChange={(e) => setEditing({ ...editing, sku: e.target.value })} />
            </AdminField>
            <AdminField label="Finish options" hint="Comma separated" className="sm:col-span-2">
              <AdminInput value={editing.finishes || ''} onChange={(e) => setEditing({ ...editing, finishes: e.target.value })} placeholder="Natural oil, Walnut stain, Ebony" />
            </AdminField>
            <AdminField label="Description" className="sm:col-span-2">
              <AdminTextarea rows={4} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </AdminField>
            <AdminField label="Customisation notes" className="sm:col-span-2">
              <AdminTextarea rows={2} value={editing.custom_options || ''} onChange={(e) => setEditing({ ...editing, custom_options: e.target.value })} />
            </AdminField>
            <div className="sm:col-span-2">
              <AdminImageList label="Images" value={editing.images || []} onChange={(images) => setEditing({ ...editing, images })} />
            </div>
            <AdminField label="Sort order">
              <AdminInput type="number" value={editing.sort_order ?? 0} onChange={(e) => setEditing({ ...editing, sort_order: e.target.value })} />
            </AdminField>
            <div className="flex items-end gap-6 pb-2">
              <AdminToggle label="Visible in shop" checked={editing.active} onChange={(active) => setEditing({ ...editing, active })} />
              <AdminToggle label="Featured" checked={editing.featured} onChange={(featured) => setEditing({ ...editing, featured })} />
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <button type="submit" disabled={saving} className="min-h-11 bg-forest px-6 text-[0.7rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep disabled:bg-charcoal/40">
              {saving ? 'Saving…' : 'Save product'}
            </button>
            <button type="button" onClick={() => setEditing(null)} className="min-h-11 border border-forest/25 px-6 text-[0.7rem] uppercase tracking-[0.16em] text-forest">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-wood/15 border-y border-wood/20">
        {products.map((product) => (
          <div key={product.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
            <div className="h-14 w-14 shrink-0 overflow-hidden bg-ivory">
              {product.images?.[0] ? (
                <Image src={product.images[0]} alt="" fittingType="fill" className="h-full w-full object-cover" />
              ) : null}
            </div>
            <div className="flex-1">
              <p className="text-sm text-forest">{product.name}</p>
              <p className="text-[0.7rem] text-forest/45">
                {[product.category, AVAILABILITY[product.availability]?.label, product.active === false ? 'Hidden' : null].filter(Boolean).join(' · ')}
              </p>
            </div>
            <p className="text-sm text-forest/80 sm:w-32 sm:text-right">{formatUGX(product.price_ugx)}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => openEdit(product)} aria-label={`Edit ${product.name}`} className="flex h-9 w-9 items-center justify-center border border-wood/25 text-forest/60 hover:border-forest hover:text-forest">
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => remove(product)} aria-label={`Delete ${product.name}`} className="flex h-9 w-9 items-center justify-center border border-wood/25 text-forest/40 hover:border-destructive hover:text-destructive">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
        {!products.length && <p className="py-8 text-center text-sm text-forest/45">No products yet — add the first piece.</p>}
      </div>
    </AdminSection>
  );
}