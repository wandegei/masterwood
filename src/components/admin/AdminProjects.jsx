import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Image } from '@/components/ui/image';
import { AdminField, AdminImageList, AdminInput, AdminSection, AdminTextarea, AdminToggle } from './fields';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);
const EMPTY = { title: '', category: '', location: '', year: '', description: '', images: [], featured: false, is_sample: false, sort_order: 0 };

export default function AdminProjects() {
  const [projects, setProjects] = useState([]);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');

  const load = () =>
    base44.entities.Project.list({ sort: 'sort_order', limit: 100 })
      .then((result) => setProjects(asArray(result)))
      .catch(() => setProjects([]));

  useEffect(() => {
    load();
  }, []);

  const save = async (event) => {
    event.preventDefault();
    if (!editing.title.trim()) {
      setMessage('Give the project a title.');
      return;
    }
    const gallery = (editing.images || []).filter(Boolean);
    const payload = {
      title: editing.title.trim(),
      category: editing.category,
      location: editing.location,
      year: editing.year,
      description: editing.description,
      image_url: gallery[0] || '',
      gallery,
      featured: Boolean(editing.featured),
      is_sample: Boolean(editing.is_sample),
      sort_order: Number(editing.sort_order) || 0,
    };
    try {
      if (editing.id) await base44.entities.Project.update(editing.id, payload);
      else await base44.entities.Project.create(payload);
      setEditing(null);
      setMessage('Project saved.');
      load();
    } catch {
      setMessage('That project could not be saved.');
    }
  };

  const remove = async (project) => {
    if (!window.confirm(`Delete “${project.title}”?`)) return;
    try {
      await base44.entities.Project.delete(project.id);
      load();
      setMessage('Project deleted.');
    } catch {
      setMessage('That project could not be deleted.');
    }
  };

  return (
    <AdminSection
      title="Portfolio"
      description="Completed projects shown on the website. Replace the sample entries with your own photography."
      aside={
        <button type="button" onClick={() => setEditing({ ...EMPTY, sort_order: projects.length })} className="inline-flex min-h-10 items-center gap-2 bg-forest px-4 text-[0.68rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep">
          <Plus className="h-3.5 w-3.5" /> New project
        </button>
      }
    >
      {message && <p className="mb-4 border border-forest/20 bg-forest/5 px-4 py-2.5 text-[0.78rem] text-forest">{message}</p>}

      {editing && (
        <form onSubmit={save} className="mb-8 border border-forest/20 bg-ivory/70 p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl text-forest">{editing.id ? 'Edit project' : 'New project'}</h3>
            <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="text-forest/40 hover:text-forest">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <AdminField label="Title" className="sm:col-span-2">
              <AdminInput value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            </AdminField>
            <AdminField label="Category">
              <AdminInput value={editing.category || ''} onChange={(e) => setEditing({ ...editing, category: e.target.value })} placeholder="Residential, Hospitality…" />
            </AdminField>
            <AdminField label="Location">
              <AdminInput value={editing.location || ''} onChange={(e) => setEditing({ ...editing, location: e.target.value })} />
            </AdminField>
            <AdminField label="Year">
              <AdminInput value={editing.year || ''} onChange={(e) => setEditing({ ...editing, year: e.target.value })} />
            </AdminField>
            <AdminField label="Sort order">
              <AdminInput type="number" value={editing.sort_order ?? 0} onChange={(e) => setEditing({ ...editing, sort_order: e.target.value })} />
            </AdminField>
            <AdminField label="Description" className="sm:col-span-2">
              <AdminTextarea rows={3} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </AdminField>
            <div className="sm:col-span-2">
              <AdminImageList label="Photographs" value={editing.images || []} onChange={(images) => setEditing({ ...editing, images })} bucket="project-images" hint="The first image is used as the cover." />
            </div>
            <div className="flex items-end gap-6 pb-2 sm:col-span-2">
              <AdminToggle label="Featured" checked={editing.featured} onChange={(featured) => setEditing({ ...editing, featured })} />
              <AdminToggle label="This is a sample entry" checked={editing.is_sample} onChange={(is_sample) => setEditing({ ...editing, is_sample })} />
            </div>
          </div>
          <div className="mt-6 flex gap-3">
            <button type="submit" className="min-h-11 bg-forest px-6 text-[0.7rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep">Save project</button>
            <button type="button" onClick={() => setEditing(null)} className="min-h-11 border border-forest/25 px-6 text-[0.7rem] uppercase tracking-[0.16em] text-forest">Cancel</button>
          </div>
        </form>
      )}

      <div className="divide-y divide-wood/15 border-y border-wood/20">
        {projects.map((project) => (
          <div key={project.id} className="flex items-center gap-3 py-3">
            <div className="h-12 w-16 shrink-0 overflow-hidden bg-ivory">
              {project.image_url ? <Image src={project.image_url} alt="" fittingType="fill" className="h-full w-full object-cover" /> : null}
            </div>
            <div className="flex-1">
              <p className="text-sm text-forest">{project.title}</p>
              <p className="text-[0.7rem] text-forest/45">
                {[project.category, project.location, project.year].filter(Boolean).join(' · ')}
                {project.is_sample ? ' · sample' : ''}
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setEditing({ ...project, images: project.gallery?.length ? project.gallery : project.image_url ? [project.image_url] : [] })} aria-label={`Edit ${project.title}`} className="flex h-9 w-9 items-center justify-center border border-wood/25 text-forest/60 hover:border-forest hover:text-forest">
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => remove(project)} aria-label={`Delete ${project.title}`} className="flex h-9 w-9 items-center justify-center border border-wood/25 text-forest/40 hover:border-destructive hover:text-destructive">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
        {!projects.length && <p className="py-8 text-center text-sm text-forest/45">No projects yet.</p>}
      </div>
    </AdminSection>
  );
}