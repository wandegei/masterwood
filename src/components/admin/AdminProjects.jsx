import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Image } from '@/components/ui/image';
import { AdminField, AdminImageList, AdminInput, AdminSection, AdminTextarea, AdminToggle } from './fields';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);
const EMPTY = { title: '', category: '', location: '', year: '', description: '', images: [], featured: false, is_sample: false, sort_order: 0 };

export default function AdminProjects() {
  const [projects, setProjects] = useState([]);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [message, setMessage] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = asArray(await base44.entities.Project.list({ sort: 'sort_order', limit: 100 }));
      setProjects(rows);
      setMessage((current) => current?.type === 'error' ? null : current);
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'Portfolio projects could not be loaded. Check your connection and refresh.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filteredProjects = useMemo(() => {
    const term = search.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesFilter = filter === 'all' || (filter === 'featured' && project.featured) || (filter === 'samples' && project.is_sample);
      const searchable = [project.title, project.category, project.location, project.year, project.description].filter(Boolean).join(' ').toLowerCase();
      return matchesFilter && (!term || searchable.includes(term));
    });
  }, [projects, search, filter]);

  const openNew = () => {
    setMessage(null);
    const nextOrder = projects.reduce((max, project) => Math.max(max, Number(project.sort_order) || 0), -1) + 1;
    setEditing({ ...EMPTY, sort_order: nextOrder });
  };

  const openEdit = (project) => {
    setMessage(null);
    setEditing({ ...project, images: project.gallery?.length ? project.gallery : project.image_url ? [project.image_url] : [] });
  };

  const update = (key, value) => setEditing((current) => ({ ...current, [key]: value }));

  const save = async (event) => {
    event.preventDefault();
    if (!editing || saving) return;

    const title = String(editing.title || '').trim();
    const sortOrder = Number(editing.sort_order);
    const gallery = (Array.isArray(editing.images) ? editing.images : [])
      .map((url) => String(url || '').trim())
      .filter(Boolean);

    if (!title) {
      setMessage({ type: 'error', text: 'Enter a project title before saving.' });
      return;
    }
    if (!Number.isFinite(sortOrder)) {
      setMessage({ type: 'error', text: 'Enter a valid display order.' });
      return;
    }

    const payload = {
      title,
      category: String(editing.category || '').trim() || null,
      location: String(editing.location || '').trim() || null,
      year: String(editing.year || '').trim() || null,
      description: String(editing.description || '').trim() || null,
      image_url: gallery[0] || null,
      gallery,
      featured: Boolean(editing.featured),
      is_sample: Boolean(editing.is_sample),
      sort_order: sortOrder,
    };

    setSaving(true);
    setMessage(null);
    try {
      if (editing.id) await base44.entities.Project.update(editing.id, payload);
      else await base44.entities.Project.create(payload);
      setEditing(null);
      setMessage({ type: 'success', text: 'Portfolio project saved successfully.' });
      await load();
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'Project could not be saved. Check that you are signed in as an administrator, then try again.' });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (project) => {
    const confirmed = window.confirm(`Delete “${project.title}”? This removes the portfolio record from the website and cannot be undone. Stored photographs are not deleted.`);
    if (!confirmed) return;

    setDeletingId(project.id);
    setMessage(null);
    try {
      await base44.entities.Project.delete(project.id);
      setProjects((current) => current.filter((item) => item.id !== project.id));
      if (editing?.id === project.id) setEditing(null);
      setMessage({ type: 'success', text: 'Portfolio project removed.' });
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'Project could not be deleted. Check your administrator access and try again.' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AdminSection
      title="Portfolio"
      description="Manage completed furniture and interior projects shown on the website. Add project details, upload photographs, choose featured work and organise display order."
      aside={
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={load} disabled={loading || saving} className="inline-flex min-h-10 items-center gap-2 border border-forest/25 px-3 text-[0.68rem] uppercase tracking-[0.12em] text-forest hover:border-forest disabled:opacity-50">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button type="button" onClick={openNew} disabled={saving} className="inline-flex min-h-10 items-center gap-2 bg-forest px-4 text-[0.68rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep disabled:opacity-50">
            <Plus className="h-3.5 w-3.5" /> New project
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

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="border border-wood/20 bg-ivory/50 p-3"><p className="text-[0.65rem] uppercase tracking-[0.12em] text-forest/45">All projects</p><p className="mt-1 text-xl text-forest">{projects.length}</p></div>
        <div className="border border-wood/20 bg-ivory/50 p-3"><p className="text-[0.65rem] uppercase tracking-[0.12em] text-forest/45">Featured</p><p className="mt-1 text-xl text-forest">{projects.filter((item) => item.featured).length}</p></div>
        <div className="border border-wood/20 bg-ivory/50 p-3 col-span-2 sm:col-span-1"><p className="text-[0.65rem] uppercase tracking-[0.12em] text-forest/45">Sample entries</p><p className="mt-1 text-xl text-forest">{projects.filter((item) => item.is_sample).length}</p></div>
      </div>

      {editing && (
        <form onSubmit={save} className="mb-8 border border-forest/20 bg-ivory/70 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl text-forest">{editing.id ? 'Edit project' : 'New project'}</h3>
              <p className="mt-1 text-xs text-forest/50">A project title is required. The first photograph becomes the cover image.</p>
            </div>
            <button type="button" onClick={() => setEditing(null)} disabled={saving} aria-label="Close form" className="text-forest/40 hover:text-forest disabled:opacity-50"><X className="h-4 w-4" /></button>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <AdminField label="Project title *" className="sm:col-span-2">
              <AdminInput required maxLength={140} value={editing.title} onChange={(event) => update('title', event.target.value)} placeholder="e.g. Bespoke dining room installation" />
            </AdminField>
            <AdminField label="Category">
              <AdminInput maxLength={100} value={editing.category || ''} onChange={(event) => update('category', event.target.value)} placeholder="Residential, Office, Hospitality…" />
            </AdminField>
            <AdminField label="Location">
              <AdminInput maxLength={120} value={editing.location || ''} onChange={(event) => update('location', event.target.value)} placeholder="e.g. Kampala" />
            </AdminField>
            <AdminField label="Year">
              <AdminInput maxLength={20} value={editing.year || ''} onChange={(event) => update('year', event.target.value)} placeholder="e.g. 2026" />
            </AdminField>
            <AdminField label="Display order" hint="Smaller numbers appear first.">
              <AdminInput type="number" step="1" value={editing.sort_order ?? 0} onChange={(event) => update('sort_order', event.target.value)} />
            </AdminField>
            <AdminField label="Project description" className="sm:col-span-2">
              <AdminTextarea rows={3} maxLength={1200} value={editing.description || ''} onChange={(event) => update('description', event.target.value)} placeholder="Describe the furniture, materials, finish or space." />
            </AdminField>
            <div className="sm:col-span-2">
              <AdminImageList bucket="project-images" label="Project photographs" value={editing.images || []} onChange={(images) => update('images', images)} hint="Upload JPG, PNG or WebP images (up to 6 MB each), or add image links. The first image is the cover." />
            </div>
            <div className="flex flex-wrap items-end gap-6 pb-2 sm:col-span-2">
              <AdminToggle label="Feature this project on the website" checked={editing.featured} onChange={(featured) => update('featured', featured)} />
              <AdminToggle label="Mark as a sample entry" checked={editing.is_sample} onChange={(is_sample) => update('is_sample', is_sample)} />
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center gap-2 bg-forest px-6 text-[0.7rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep disabled:cursor-not-allowed disabled:opacity-60">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}{saving ? 'Saving…' : 'Save project'}
            </button>
            <button type="button" disabled={saving} onClick={() => setEditing(null)} className="min-h-11 border border-forest/25 px-6 text-[0.7rem] uppercase tracking-[0.16em] text-forest disabled:opacity-50">Cancel</button>
          </div>
        </form>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-forest/35" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, category, location or description…" className="min-h-11 w-full border border-wood/30 bg-white pl-10 pr-3 text-sm text-forest placeholder:text-forest/35 focus:border-forest/60 focus:outline-none" />
        </label>
        <select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter portfolio projects" className="min-h-11 border border-wood/30 bg-white px-3 text-sm text-forest focus:border-forest/60 focus:outline-none">
          <option value="all">All projects</option>
          <option value="featured">Featured only</option>
          <option value="samples">Sample entries</option>
        </select>
      </div>

      <div className="mb-3 text-xs text-forest/50">Showing {filteredProjects.length} of {projects.length} projects</div>
      <div className="divide-y divide-wood/15 border-y border-wood/20">
        {loading && !projects.length && <div className="flex items-center justify-center gap-2 py-10 text-sm text-forest/50"><Loader2 className="h-4 w-4 animate-spin" /> Loading portfolio…</div>}
        {!loading && !filteredProjects.length && (
          <div className="py-10 text-center">
            <p className="text-sm text-forest/60">{projects.length ? 'No projects match your search or filter.' : 'No portfolio projects have been added yet.'}</p>
            {!projects.length && <button type="button" onClick={openNew} className="mt-3 inline-flex min-h-10 items-center gap-2 bg-forest px-4 text-[0.68rem] uppercase tracking-[0.14em] text-ivory hover:bg-forest-deep"><Plus className="h-3.5 w-3.5" /> Add your first project</button>}
          </div>
        )}
        {filteredProjects.map((project) => (
          <div key={project.id} className="flex flex-wrap items-center gap-3 py-3">
            <div className="h-16 w-20 shrink-0 overflow-hidden border border-wood/15 bg-ivory">
              {project.image_url ? <Image src={project.image_url} alt={project.title} fittingType="fill" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[0.65rem] text-forest/35">No image</div>}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm text-forest">{project.title}</p>
                {project.featured && <span className="border border-forest/20 bg-forest/5 px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.1em] text-forest">Featured</span>}
                {project.is_sample && <span className="border border-wood/25 bg-wood/5 px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.1em] text-forest/55">Sample</span>}
              </div>
              <p className="mt-0.5 truncate text-[0.7rem] text-forest/45">{[project.category, project.location, project.year].filter(Boolean).join(' · ') || 'No category or project details added'}</p>
              <p className="mt-0.5 text-[0.65rem] text-forest/40">{project.gallery?.length || (project.image_url ? 1 : 0)} photograph{(project.gallery?.length || (project.image_url ? 1 : 0)) === 1 ? '' : 's'} · Display order {project.sort_order ?? 0}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => openEdit(project)} disabled={saving || Boolean(deletingId)} aria-label={`Edit ${project.title}`} className="flex h-9 w-9 items-center justify-center border border-wood/25 text-forest/60 hover:border-forest hover:text-forest disabled:opacity-40"><Pencil className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => remove(project)} disabled={deletingId === project.id || saving} aria-label={`Delete ${project.title}`} className="flex h-9 w-9 items-center justify-center border border-wood/25 text-forest/40 hover:border-destructive hover:text-destructive disabled:opacity-40">{deletingId === project.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}</button>
            </div>
          </div>
        ))}
      </div>
    </AdminSection>
  );
}
