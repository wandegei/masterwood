import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Image } from '@/components/ui/image';
import { AdminField, AdminImageList, AdminInput, AdminSection, AdminTextarea, AdminToggle } from './fields';
import { slugify } from '@/lib/format';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);
const EMPTY = { name: '', slug: '', blurb: '', image_url: '', images: [], sort_order: 0, active: true };

export default function AdminCategories({ onChange }) {
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');

  const load = () =>
    base44.entities.Category.list({ sort: 'sort_order', limit: 100 })
      .then((result) => {
        const rows = asArray(result);
        setCategories(rows);
        onChange?.(rows);
      })
      .catch(() => setCategories([]));

  useEffect(() => {
    load();
  }, []);

  const save = async (event) => {
    event.preventDefault();
    if (!editing.name.trim()) {
      setMessage('Give the category a name.');
      return;
    }
    const payload = {
      name: editing.name.trim(),
      slug: editing.slug?.trim() || slugify(editing.name),
      blurb: editing.blurb,
      image_url: (editing.images || [])[0] || editing.image_url || '',
      sort_order: Number(editing.sort_order) || 0,
      active: Boolean(editing.active),
    };
    try {
      if (editing.id) await base44.entities.Category.update(editing.id, payload);
      else await base44.entities.Category.create(payload);
      setEditing(null);
      setMessage('Category saved.');
      load();
    } catch {
      setMessage('That category could not be saved.');
    }
  };

  const remove = async (category) => {
    if (!window.confirm(`Delete “${category.name}”? Products keep their category label.`)) return;
    try {
      await base44.entities.Category.delete(category.id);
      load();
      setMessage('Category deleted.');
    } catch {
      setMessage('That category could not be deleted.');
    }
  };

  return (
    <AdminSection
      title="Categories"
      description="Categories drive the shop filters and the homepage grid."
      aside={
        <button type="button" onClick={() => setEditing({ ...EMPTY, sort_order: categories.length })} className="inline-flex min-h-10 items-center gap-2 bg-forest px-4 text-[0.68rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep">
          <Plus className="h-3.5 w-3.5" /> New category
        </button>
      }
    >
      {message && <p className="mb-4 border border-forest/20 bg-forest/5 px-4 py-2.5 text-[0.78rem] text-forest">{message}</p>}

      {editing && (
        <form onSubmit={save} className="mb-8 border border-forest/20 bg-ivory/70 p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl text-forest">{editing.id ? 'Edit category' : 'New category'}</h3>
            <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="text-forest/40 hover:text-forest">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <AdminField label="Name">
              <AdminInput value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </AdminField>
            <AdminField label="URL slug" hint="Leave blank to generate">
              <AdminInput value={editing.slug || ''} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} placeholder={slugify(editing.name)} />
            </AdminField>
            <AdminField label="Short description" className="sm:col-span-2">
              <AdminTextarea rows={2} value={editing.blurb || ''} onChange={(e) => setEditing({ ...editing, blurb: e.target.value })} />
            </AdminField>
            <div className="sm:col-span-2">
              <AdminImageList label="Category image" value={editing.images || (editing.image_url ? [editing.image_url] : [])} onChange={(images) => setEditing({ ...editing, images })} />
            </div>
            <AdminField label="Sort order">
              <AdminInput type="number" value={editing.sort_order ?? 0} onChange={(e) => setEditing({ ...editing, sort_order: e.target.value })} />
            </AdminField>
            <div className="flex items-end pb-2">
              <AdminToggle label="Visible" checked={editing.active} onChange={(active) => setEditing({ ...editing, active })} />
            </div>
          </div>
          <div className="mt-6 flex gap-3">
            <button type="submit" className="min-h-11 bg-forest px-6 text-[0.7rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep">Save</button>
            <button type="button" onClick={() => setEditing(null)} className="min-h-11 border border-forest/25 px-6 text-[0.7rem] uppercase tracking-[0.16em] text-forest">Cancel</button>
          </div>
        </form>
      )}

      <div className="divide-y divide-wood/15 border-y border-wood/20">
        {categories.map((category) => (
          <div key={category.id} className="flex items-center gap-3 py-3">
            <div className="h-12 w-12 shrink-0 overflow-hidden bg-ivory">
              {category.image_url ? <Image src={category.image_url} alt="" fittingType="fill" className="h-full w-full object-cover" /> : null}
            </div>
            <div className="flex-1">
              <p className="text-sm text-forest">{category.name}</p>
              <p className="text-[0.7rem] text-forest/45">{category.blurb}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setEditing({ ...category, images: category.image_url ? [category.image_url] : [] })} aria-label={`Edit ${category.name}`} className="flex h-9 w-9 items-center justify-center border border-wood/25 text-forest/60 hover:border-forest hover:text-forest">
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => remove(category)} aria-label={`Delete ${category.name}`} className="flex h-9 w-9 items-center justify-center border border-wood/25 text-forest/40 hover:border-destructive hover:text-destructive">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
        {!categories.length && <p className="py-8 text-center text-sm text-forest/45">No categories yet.</p>}
      </div>
    </AdminSection>
  );
}