import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import Reveal from '@/components/site/Reveal';
import ProductCard from '@/components/site/ProductCard';
import { base44 } from '@/api/base44Client';
import { sampleProducts } from '@/data/sampleCatalog';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);

export default function FeaturedProducts() {
  const [products, setProducts] = useState(sampleProducts);

  useEffect(() => {
    base44.entities.Product.filter({ active: true, featured: true }, { sort: 'sort_order', limit: 6 })
      .then(async (result) => {
        let rows = asArray(result);
        if (!rows.length) {
          const fallback = await base44.entities.Product.filter(
            { active: true },
            { sort: 'sort_order', limit: 6 }
          ).catch(() => []);
          rows = asArray(fallback);
        }
        if (rows.length) setProducts(rows);
      })
      .catch(() => {});
  }, []);

  return (
    <section className="border-y border-wood/20 bg-ivory-deep/50">
      <div className="mx-auto max-w-[1400px] px-6 py-20 lg:px-10 lg:py-28">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <Reveal>
            <p className="label-caps text-wood">Ready-made & made-to-order</p>
            <h2 className="mt-4 font-display text-4xl leading-[1.08] text-forest sm:text-5xl">
              Signature pieces
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <Link
              to="/shop"
              className="link-underline inline-flex items-center gap-2 text-[0.72rem] uppercase tracking-[0.2em] text-forest/70 hover:text-forest"
            >
              Shop all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.slice(0, 6).map((product, index) => (
            <Reveal key={product.id} delay={(index % 3) * 0.06}>
              <ProductCard product={product} priority={index < 3} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )}