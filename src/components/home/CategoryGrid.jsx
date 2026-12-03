import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Image } from '@/components/ui/image';
import Reveal from '@/components/site/Reveal';
import { base44 } from '@/api/base44Client';
import { sampleCategories } from '@/data/sampleCatalog';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);

export default function CategoryGrid() {
  const [categories, setCategories] = useState(sampleCategories);

  useEffect(() => {
    base44.entities.Category.filter({ active: true }, { sort: 'sort_order', limit: 12 })
      .then((result) => {
        const rows = asArray(result);
        if (rows.length) setCategories(rows);
      })
      .catch(() => {});
  }, []);

  return (
    <section className="mx-auto max-w-[1400px] px-6 py-20 lg:px-10 lg:py-28">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <Reveal>
          <p className="label-caps text-wood">Browse the workshop</p>
          <h2 className="mt-4 max-w-xl font-display text-4xl leading-[1.08] text-forest sm:text-5xl">
            Rooms we build for
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <Link
            to="/shop"
            className="link-underline inline-flex items-center gap-2 text-[0.72rem] uppercase tracking-[0.2em] text-forest/70 hover:text-forest"
          >
            All furniture <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category, index) => (
          <Reveal key={category.slug || category.id} delay={(index % 3) * 0.07}>
            <Link
              to={`/shop?category=${category.slug}`}
              className="group relative block aspect-[4/5] overflow-hidden bg-forest-deep sm:aspect-[5/6]"
            >
              <Image
                src={category.image_url}
                alt={category.name}
                fittingType="fill"
                className="h-full w-full object-cover opacity-90 transition-all duration-1000 ease-out group-hover:scale-[1.05] group-hover:opacity-100"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/85 via-forest-deep/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6">
                <div>
                  <h3 className="font-display text-[1.7rem] leading-tight text-ivory">{category.name}</h3>
                  <p className="mt-1 max-w-[16rem] text-[0.78rem] leading-relaxed text-ivory/60">
                    {category.blurb}
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-ivory/30 text-ivory transition-colors group-hover:border-gold group-hover:text-gold">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}