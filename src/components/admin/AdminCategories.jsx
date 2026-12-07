import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Image } from '@/components/ui/image';
import { AdminField, AdminImageList, AdminInput, AdminSection, AdminTextarea, AdminToggle } from './fields';
import { slugify } from '@/lib/format';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);
const EMPTY = { name: '', slug: '', blurb: '', image_url: '', images: [], sort_order: 0, active: true };

export default function AdminCategories({ onChange }) {
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [message, setMessage] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = asArray(await base44.entities.Category.list({ sort: 'sort_order', limit: 100 }));
      setCategories(rows);
      onChange?.(rows);
      setMessage((current) => current?.type === 'error' ? current : null);
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'Categories could not be loaded. Please refresh and try again.' });
    } finally {
      setLoading(false);
    }
  }, [onChange]);

  useEffect(() => { load(); }, [load]);

  const openNew = () => {
    setMessage(null);
    setEditing({ ...EMPTY, sort_order: categories.length });
  };

  const openEdit = (category) => {
    setMessage(null);
    setEditing({ ...category, images: category.image_url ? [category.image_url] : [] });
  };

  const update = (key, value) => setEditing((current) => ({ ...current, [key]: value }));

  const save = async (event) => {
    event.preventDefault();
    if (!editing || saving) return;

    const name = String(editing.name || '').trim();
    const slug = String(editing.slug || '').trim() || slugify(name);
    const sortOrder = Number(editing.sort_order);

    if (!name) {
      setMessage({ type: 'error', text: 'Enter a category name before saving.' });
      return;
    }
    if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setMessage({ type: 'error', text: 'Use a URL slug with lowercase letters, numbers and hyphens only.' });
      return;
    }
    if (categories.some((item) => item.id !== editing.id && String(item.slug || '').toLowerCase() === slug.toLowerCase())) {
      setMessage({ type: 'error', text: 'That URL slug is already used by another category. Choose a different one.' });
      return;
    }
    if (!Number.isFinite(sortOrder)) {
      setMessage({ type: 'error', text: 'Enter a valid display order.' });
      return;
    }

    const payload = {
      name,
      slug,
      blurb: String(editing.blurb || '').trim(),
      image_url: Array.isArray(editing.images) ? (editing.images.map((url) => String(url || '').trim()).find(Boolean) || null) : (String(editing.image_url || '').trim() || null),
      sort_order: sortOrder,
      active: Boolean(editing.active),
    };

    setSaving(true);
    setMessage(null);
    try {
      if (editing.id) await base44.entities.Category.update(editing.id, payload);
      else await base44.entities.Category.create(payload);
      setEditing(null);
      setMessage({ type: 'success', text: 'Category saved successfully.' });
      await load();
    } catch (error) {
      const detail = error?.code === '23505'
        ? 'That URL slug is already in use. Choose a different slug.'
        : (error?.message || 'Please check your connection and admin access, then try again.');
      setMessage({ type: 'error', text: \`Category could not be saved. \${detail}\` });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (category) => {
    const confirmed = window.confirm(\`Delete “\${category.name}”? This cannot be undone. If products use this category, deactivate it instead.\`);
    if (!confirmed) return;

    setDeletingId(category.id);
    setMessage(null);
    try {
      const linkedProducts = asArray(await base44.entities.Product.filter({ category: category.name }, { limit: 1 }));
      if (linkedProducts.length) {
        setMessage({ type: 'error', text: 'This category is assigned to at least one product. Deactivate it instead so product listings keep their category.' });
        return;
      }
      await base44.entities.Category.delete(category.id);
      setCategories((current) => {
        const next = current.filter((item) => item.id !== category.id);
        onChange?.(next);
        return next;
      });
      setMessage({ type: 'success', text: 'Category deleted.' });
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'That category could not be deleted. Please try again.' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AdminSection
      title="Categories"
      description="Categories drive the shop filters and homepage grid. Add a clear name, short description and photograph, then choose whether it appears publicly."
      aside={
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={load} disabled={loading || saving} className="inline-flex min-h-10 items-center gap-2 border border-forest/25 px-3 text-[0.68rem] uppercase tracking-[0.12em] text-forest hover:border-forest disabled:opacity-50">
            <RefreshCw className={\`h-3.5 w-3.5 \${loading ? 'animate-spin' : ''}\`} /> Refresh
          </button>
          <button type="button" onClick={openNew} disabled={saving} className="inline-flex min-h-10 items-center gap-2 bg-forest px-4 text-[0.68rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep disabled:opacity-50">
            <Plus className="h-3.5 w-3.5" /> New category
          </button>
        </div>
      }
    >
      {message && (
        <div role="status" className={\`mb-4 flex items-start gap-2 border px-4 py-3 text-[0.78rem] \${message.type === 'error' ? 'border-red-300 bg-red-50 text-red-800' : 'border-forest/20 bg-forest/5 text-forest'}\`}>
          {message.type === 'error' ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      {editing && (
        <form onSubmit={save} className="mb-8 border border-forest/20 bg-ivory/70 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl text-forest">{editing.id ? 'Edit category' : 'New category'}</h3>
              <p className="mt-1 text-xs text-forest/50">A name and unique URL slug are required.</p>
            </div>
            <button type="button" onClick={() => setEditing(null)} disabled={saving} aria-label="Close form" className="text-forest/40 hover:text-forest disabled:opacity-50">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <AdminField label="Category name *">
              <AdminInput required maxLength={100} value={editing.name} onChange={(event) => update('name', event.target.value)} placeholder="e.g. Living Room Furniture" />
            </AdminField>
            <AdminField label="URL slug" hint="Leave blank to generate it from the category name.">
              <AdminInput value={editing.slug || ''} onChange={(event) => update('slug', event.target.value)} placeholder={slugify(editing.name)} />
            </AdminField>
            <AdminField label="Short description" className="sm:col-span-2">
              <AdminTextarea rows={2} maxLength={300} value={editing.blurb || ''} onChange={(event) => update('blurb', event.target.value)} placeholder="A short introduction shown with this category." />
            </AdminField>
            <div className="sm:col-span-2">
              <AdminImageList label="Category photograph" value={editing.images || (editing.image_url ? [editing.image_url] : [])} onChange={(images) => update('images', images.slice(-1))} hint="Upload one clear photograph that represents this furniture category." />
            </div>
            <AdminField label="Display order" hint="Smaller numbers appear first.">
              <AdminInput type="number" step="1" value={editing.sort_order ?? 0} onChange={(event) => update('sort_order', event.target.value)} />
            </AdminField>
            <div className="flex items-end pb-2">
              <AdminToggle label="Visible on the public website" checked={editing.active} onChange={(active) => update('active', active)} />
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center gap-2 bg-forest px-6 text-[0.7rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep disabled:cursor-not-allowed disabled:opacity-60">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}{saving ? 'Saving…' : 'Save category'}
            </button>
            <button type="button" disabled={saving} onClick={() => setEditing(null)} className="min-h-11 border border-forest/25 px-6 text-[0.7rem] uppercase tracking-[0.16em] text-forest disabled:opacity-50">Cancel</button>
          </div>
        </form>
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-forest/50">
        <span>{categories.length} {categories.length === 1 ? 'category' : 'categories'}</span>
        <span>{categories.filter((item) => item.active).length} visible on the website</span>
      </div>

      <div className="divide-y divide-wood/15 border-y border-wood/20">
        {loading && !categories.length && (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-forest/50">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading categories…
          </div>
        )}
        {!loading && !categories.length && (
          <div className="py-10 text-center">
            <p className="text-sm text-forest/60">No categories have been added yet.</p>
            <button type="button" onClick={openNew} className="mt-3 inline-flex min-h-10 items-center gap-2 bg-forest px-4 text-[0.68rem] uppercase tracking-[0.14em] text-ivory hover:bg-forest-deep">
              <Plus className="h-3.5 w-3.5" /> Add your first category
            </button>
          </div>
        )}
        {categories.map((category) => (
          <div key={category.id} className="flex flex-wrap items-center gap-3 py-3">
            <div className="h-14 w-14 shrink-0 overflow-hidden bg-ivory">
              {category.image_url ? <Image src={category.image_url} alt="" fittingType="fill" className="h-full w-full object-cover" /> : null}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm text-forest">{category.name}</p>
                <span className={\`border px-2 py-0.5 text-[0.62rem] uppercase tracking-[0.1em] \${category.active ? 'border-forest/20 bg-forest/5 text-forest' : 'border-wood/25 bg-wood/5 text-forest/45'}\`}>
                  {category.active ? 'Visible' : 'Hidden'}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[0.7rem] text-forest/45">{category.blurb || category.slug || 'No description added'}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => openEdit(category)} aria-label={\`Edit \${category.name}\`} className="flex h-9 w-9 items-center justify-center border border-wood/25 text-forest/60 hover:border-forest hover:text-forest">
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => remove(category)} disabled={deletingId === category.id || saving} aria-label={\`Delete \${category.name}\`} className="flex h-9 w-9 items-center justify-center border border-wood/25 text-forest/40 hover:border-destructive hover:text-destructive disabled:opacity-40">
                {deletingId === category.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        ))}
      </div>
    </AdminSection>
  );
}
