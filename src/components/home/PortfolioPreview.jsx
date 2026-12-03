import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Image } from '@/components/ui/image';
import Reveal from '@/components/site/Reveal';
import { base44 } from '@/api/base44Client';
import { sampleProjects } from '@/data/sampleCatalog';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);

export default function PortfolioPreview() {
  const [projects, setProjects] = useState(sampleProjects);

  useEffect(() => {
    base44.entities.Project.list({ sort: 'sort_order', limit: 2 })
      .then((result) => {
        const rows = asArray(result);
        if (rows.length) setProjects(rows);
      })
      .catch(() => {});
  }, []);

  return (
    <section className="mx-auto max-w-[1400px] px-6 py-20 lg:px-10 lg:py-28">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <Reveal>
          <p className="label-caps text-wood">Selected work</p>
          <h2 className="mt-4 font-display text-4xl leading-[1.08] text-forest sm:text-5xl">
            Fitted, finished
            <br />
            and in use
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <Link
            to="/portfolio"
            className="link-underline inline-flex items-center gap-2 text-[0.72rem] uppercase tracking-[0.2em] text-forest/70 hover:text-forest"
          >
            View portfolio <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-5 lg:grid-cols-2">
        {projects.slice(0, 2).map((project, index) => (
          <Reveal key={project.id || project.title} delay={index * 0.08}>
            <Link to="/portfolio" className="group block">
              <div className="relative aspect-[3/2] overflow-hidden bg-ivory-deep">
                <Image
                  src={project.image_url}
                  alt={project.title}
                  fittingType="fill"
                  className="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.04]"
                />
              </div>
              <div className="mt-5 flex items-start justify-between gap-6 border-b border-wood/25 pb-5">
                <div>
                  <h3 className="font-display text-[1.6rem] leading-snug text-forest">{project.title}</h3>
                  <p className="mt-1 text-[0.78rem] uppercase tracking-[0.16em] text-forest/45">
                    {[project.category, project.location, project.year].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <ArrowUpRight className="mt-2 h-4 w-4 shrink-0 text-forest/40 transition-colors group-hover:text-gold-deep" />
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}