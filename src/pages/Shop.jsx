import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/site/PageHeader';
import ProductCard from '@/components/site/ProductCard';
import SheetSelect from '@/components/site/SheetSelect';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);

const SORTS = [
  { value: 'featured', label: 'Curated order', sort: 'sort_order' },
  { value: 'price-low', label: 'Price: low to high', sort: 'price_ugx' },
  { value: 'price-high', label: 'Price: high to low', sort: '-price_ugx' },
  { value: 'newest', label: 'Newest first', sort: '-created_date' },
];

const AVAILABILITY_FILTERS = [
  { value: 'all', label: 'All pieces' },
  { value: 'in_stock', label: 'In stock' },
  { value: 'made_to_order', label: 'Made to order' },
];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const categorySlug = params.get('category') || 'all';

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [availability, setAvailability] = useState('all');
  const [sort, setSort] = useState('featured');
  const [error, setError] = useState('');

  useEffect(() => {
    base44.entities.Category.filter({ active: true }, { sort: 'sort_order', limit: 40 })
      .then((result) => setCategories(asArray(result)))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search), 350);
    return () => clearTimeout(timer);
  }, [search]);

  const activeCategory = categories.find((item) => item.slug === categorySlug);

  useEffect(() => {
    if (categorySlug !== 'all' && !categories.length) return;
    let active = true;
    setLoading(true);
    setError('');

    const query = { active: true };
    if (activeCategory) query.category = activeCategory.name;
    if (availability !== 'all') query.availability = availability;
    if (debounced.trim()) query.name = { $regex: debounced.trim(), $options: 'i' };

    const sortValue = SORTS.find((item) => item.value === sort)?.sort || 'sort_order';

    base44.entities.Product.filter(query, { sort: sortValue, limit: 60 })
      .then((result) => {
        if (active) setProducts(asArray(result));
      })
      .catch(() => {
        if (active) setError('The catalogue could not be loaded. Please refresh and try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [categorySlug, activeCategory?.name, availability, debounced, sort, categories.length]);

  const setCategory = (slug) => {
    const next = new URLSearchParams(params);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setParams(next, { replace: true });
  };

  const clearFilters = () => {
    setSearch('');
    setAvailability('all');
    setSort('featured');
    setParams(new URLSearchParams(), { replace: true });
  };

  const hasFilters = search || availability !== 'all' || categorySlug !== 'all' || sort !== 'featured';

  return (
    <>
      <PageHeader
        eyebrow="The catalogue"
        title="Furniture made to last"
        description="Every price is in Uganda Shillings. Pieces marked in stock are ready in the workshop; made-to-order pieces are built once your order is confirmed."
      />

      <section className="mx-auto max-w-[1400px] px-6 py-12 lg:px-10 lg:py-16">
        <div className="flex flex-col gap-6 border-b border-wood/25 pb-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCategory('all')}
              className={`min-h-10 border px-4 text-[0.7rem] uppercase tracking-[0.16em] transition-colors ${
                categorySlug === 'all'
                  ? 'border-forest bg-forest text-ivory'
                  : 'border-wood/30 text-forest/70 hover:border-forest/50'
              }`}
            >
              All
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setCategory(category.slug)}
                className={`min-h-10 border px-4 text-[0.7rem] uppercase tracking-[0.16em] transition-colors ${
                  categorySlug === category.slug
                    ? 'border-forest bg-forest text-ivory'
                    : 'border-wood/30 text-forest/70 hover:border-forest/50'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-forest/35" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tables, chairs, desks…"
                aria-label="Search furniture"
                className="h-12 w-full border border-wood/30 bg-white/70 pl-11 pr-4 text-sm text-forest placeholder:text-forest/35 focus:border-forest/50 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <SheetSelect
                value={availability}
                onChange={setAvailability}
                options={AVAILABILITY_FILTERS}
                label="Availability"
                ariaLabel="Filter by availability"
                triggerClassName="h-12"
              />
              <SheetSelect
                value={sort}
                onChange={setSort}
                options={SORTS}
                label="Sort by"
                ariaLabel="Sort products"
                triggerClassName="h-12"
              />
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex h-12 items-center gap-2 px-2 text-[0.7rem] uppercase tracking-[0.16em] text-forest/50 hover:text-forest"
                >
                  <X className="h-3.5 w-3.5" /> Clear
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between">
          <p className="text-[0.78rem] text-forest/50">
            {loading ? 'Loading pieces…' : `${products.length} ${products.length === 1 ? 'piece' : 'pieces'}`}
          </p>
          {activeCategory && (
            <p className="text-[0.7rem] uppercase tracking-[0.16em] text-wood">{activeCategory.name}</p>
          )}
        </div>

        {error && (
          <p className="mt-8 border border-destructive/30 bg-destructive/5 px-5 py-4 text-sm text-destructive">
            {error}
          </p>
        )}

        {!loading && !error && !products.length && (
          <div className="mt-10 border border-wood/25 bg-white/50 px-6 py-20 text-center">
            <p className="font-display text-2xl text-forest">Nothing matches those filters yet</p>
            <p className="mx-auto mt-3 max-w-sm text-sm text-forest/55">
              Try a different category, or commission the piece you have in mind.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-6 inline-flex min-h-11 items-center border border-forest px-5 text-[0.7rem] uppercase tracking-[0.18em] text-forest hover:bg-forest hover:text-ivory"
            >
              Reset filters
            </button>
          </div>
        )}

        {loading ? (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="animate-pulse border border-wood/20 bg-white/40">
                <div className="aspect-[4/5] bg-ivory-deep" />
                <div className="space-y-3 p-5">
                  <div className="h-2 w-1/3 bg-wood/20" />
                  <div className="h-4 w-2/3 bg-wood/20" />
                  <div className="h-3 w-1/2 bg-wood/15" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}