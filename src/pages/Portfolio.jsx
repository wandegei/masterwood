import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Image } from '@/components/ui/image';
import PageHeader from '@/components/site/PageHeader';
import Reveal from '@/components/site/Reveal';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);

export default function Portfolio() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    base44.entities.Project.list({ sort: 'sort_order', limit: 60 })
      .then((result) => setProjects(asArray(result)))
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(projects.map((project) => project.category).filter(Boolean)))],
    [projects]
  );

  const visible = filter === 'all' ? projects : projects.filter((project) => project.category === filter);

  return (
    <>
      <PageHeader
        eyebrow="Portfolio"
        title="Work that lives in real rooms"
        description="Fitted furniture, custom pieces and interior joinery delivered for homes and businesses in Uganda."
      />

      <section className="mx-auto max-w-[1400px] px-6 py-12 lg:px-10 lg:py-16">
        {categories.length > 2 && (
          <div className="flex flex-wrap gap-2 border-b border-wood/25 pb-6">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setFilter(category)}
                className={`min-h-10 border px-4 text-[0.7rem] uppercase tracking-[0.16em] transition-colors ${
                  filter === category
                    ? 'border-forest bg-forest text-ivory'
                    : 'border-wood/30 text-forest/70 hover:border-forest/50'
                }`}
              >
                {category === 'all' ? 'All work' : category}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="animate-pulse">
                <div className="aspect-[3/2] bg-ivory-deep" />
                <div className="mt-4 h-4 w-1/2 bg-wood/20" />
              </div>
            ))}
          </div>
        )}

        {!loading && !visible.length && (
          <div className="mt-10 border border-wood/25 bg-white/50 px-6 py-20 text-center">
            <p className="font-display text-2xl text-forest">Project photography is on its way</p>
            <p className="mx-auto mt-3 max-w-sm text-sm text-forest/55">
              Our completed projects will be published here as photography is finished.
            </p>
          </div>
        )}

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          {visible.map((project, index) => (
            <Reveal key={project.id} delay={(index % 2) * 0.08}>
              <article className="group">
                <div className="relative aspect-[3/2] overflow-hidden bg-ivory-deep">
                  {project.image_url ? (
                    <Image
                      src={project.image_url}
                      alt={project.title}
                      fittingType="fill"
                      className="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="h-full w-full bg-gradient-to-br from-ivory-deep to-gold/20" />
                  )}
                </div>
                <div className="mt-5 border-b border-wood/25 pb-5">
                  <p className="label-caps text-[0.6rem] text-wood">
                    {[project.category, project.location, project.year].filter(Boolean).join(' · ')}
                  </p>
                  <h2 className="mt-2 font-display text-[1.7rem] leading-snug text-forest">{project.title}</h2>
                  {project.description && (
                    <p className="mt-2 max-w-xl text-[0.85rem] leading-relaxed text-forest/60">
                      {project.description}
                    </p>
                  )}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}