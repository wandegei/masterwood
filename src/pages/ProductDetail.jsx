import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Minus, Plus, Ruler, Truck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Image } from '@/components/ui/image';
import ProductCard from '@/components/site/ProductCard';
import { useCart } from '@/lib/cart';
import { useSiteSettings } from '@/lib/SiteSettingsContext';
import { AVAILABILITY, formatUGX } from '@/lib/format';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);

export default function ProductDetail() {
  const { slug } = useParams();
  const settings = useSiteSettings();
  const { addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [finish, setFinish] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveImage(0);
    setQuantity(1);
    setAdded(false);

    base44.entities.Product.filter({ slug, active: true }, { limit: 1 })
      .then(async (result) => {
        const found = asArray(result)[0] || null;
        if (!active) return;
        setProduct(found);
        setFinish(found?.finishes?.[0] || '');
        if (found?.category) {
          const more = await base44.entities.Product.filter(
            { category: found.category, active: true },
            { sort: 'sort_order', limit: 4 }
          ).catch(() => []);
          if (active) setRelated(asArray(more).filter((item) => item.id !== found.id).slice(0, 3));
        }
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (loading || product) return;
    const meta = document.createElement('meta');
    meta.name = 'prerender-status-code';
    meta.content = '404';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, [loading, product]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1400px] px-6 py-20 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="aspect-[4/5] animate-pulse bg-ivory-deep" />
          <div className="space-y-4">
            <div className="h-3 w-1/4 animate-pulse bg-wood/20" />
            <div className="h-10 w-2/3 animate-pulse bg-wood/20" />
            <div className="h-4 w-1/3 animate-pulse bg-wood/15" />
            <div className="h-24 w-full animate-pulse bg-wood/10" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <p className="label-caps text-wood">Not found</p>
        <h1 className="mt-4 font-display text-4xl text-forest">This piece is no longer listed</h1>
        <p className="mt-4 text-sm text-forest/60">
          It may have been sold or moved. Browse the catalogue, or ask us to make it again.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/shop" className="inline-flex min-h-12 items-center bg-forest px-6 text-[0.72rem] uppercase tracking-[0.18em] text-ivory">
            Back to the shop
          </Link>
          <Link to="/custom" className="inline-flex min-h-12 items-center border border-forest/30 px-6 text-[0.72rem] uppercase tracking-[0.18em] text-forest">
            Commission it
          </Link>
        </div>
      </div>
    );
  }

  const availability = AVAILABILITY[product.availability] || AVAILABILITY.in_stock;
  const soldOut = product.availability === 'out_of_stock';
  const images = product.images?.length ? product.images : [];
  const whatsapp = (settings.whatsapp || '').replace(/[^0-9]/g, '');

  const handleAdd = () => {
    addItem(product, quantity, finish);
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  return (
    <>
      <div className="mx-auto max-w-[1400px] px-6 pt-8 lg:px-10">
        <Link to="/shop" className="inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.18em] text-forest/50 hover:text-forest">
          <ArrowLeft className="h-3.5 w-3.5" /> All furniture
        </Link>
      </div>

      <section className="mx-auto grid max-w-[1400px] gap-10 px-6 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-10 lg:py-14">
        <div>
          <div className="relative aspect-[4/5] overflow-hidden border border-wood/20 bg-ivory-deep">
            {images[activeImage] ? (
              <Image src={images[activeImage]} alt={product.name} fittingType="fill" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-ivory-deep to-gold/20 font-display text-2xl text-forest/40">
                {product.name}
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-3">
              {images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  aria-label={`View image ${index + 1}`}
                  className={`h-20 w-20 overflow-hidden border transition-colors ${
                    index === activeImage ? 'border-forest' : 'border-wood/25 hover:border-forest/40'
                  }`}
                >
                  <Image src={image} alt="" fittingType="fill" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:pt-4">
          <div className="flex flex-wrap items-center gap-3">
            {product.category && <p className="label-caps text-wood">{product.category}</p>}
            <span className={`px-2.5 py-1 text-[0.6rem] uppercase tracking-[0.16em] ${availability.tone}`}>
              {availability.label}
            </span>
          </div>

          <h1 className="mt-3 font-display text-4xl leading-[1.05] text-forest lg:text-5xl">{product.name}</h1>
          {product.quote_only ? (
            <p className="mt-4 text-2xl tracking-wide text-charcoal">Price on request</p>
          ) : (
            <p className="mt-4 text-2xl tracking-wide text-charcoal">{formatUGX(product.price_ugx)}</p>
          )}
          {!product.quote_only && product.compare_at_price_ugx > product.price_ugx && (
            <p className="mt-1 text-sm text-forest/40 line-through">{formatUGX(product.compare_at_price_ugx)}</p>
          )}

          {product.description && (
            <p className="mt-6 max-w-lg text-[0.95rem] leading-relaxed text-forest/65">{product.description}</p>
          )}

          {!!product.finishes?.length && (
            <div className="mt-7">
              <p className="field-label">Finish</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.finishes.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setFinish(option)}
                    aria-pressed={finish === option}
                    className={`min-h-10 border px-4 text-[0.75rem] tracking-wide transition-colors ${
                      finish === option
                        ? 'border-forest bg-forest text-ivory'
                        : 'border-wood/30 text-forest/70 hover:border-forest/50'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!product.quote_only ? (
          <div className="mt-8 flex flex-wrap items-stretch gap-3">
            <div className="flex h-[52px] items-center border border-wood/30">
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                aria-label="Decrease quantity"
                className="flex h-full w-12 items-center justify-center text-forest/60 hover:text-forest"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm text-forest">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.min(20, value + 1))}
                aria-label="Increase quantity"
                className="flex h-full w-12 items-center justify-center text-forest/60 hover:text-forest"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              disabled={soldOut}
              className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 bg-forest px-7 text-[0.74rem] uppercase tracking-[0.18em] text-ivory transition-colors hover:bg-forest-deep disabled:cursor-not-allowed disabled:bg-charcoal/30"
            >
              {added ? <><Check className="h-4 w-4" /> Added to bag</> : soldOut ? 'Currently unavailable' : 'Add to bag'}
            </button>
            <Link
              to="/cart"
              className="inline-flex min-h-[52px] items-center justify-center border border-forest/25 px-6 text-[0.74rem] uppercase tracking-[0.18em] text-forest hover:border-forest"
            >
              View bag
            </Link>
          </div>
          ) : (
            <div className="mt-8 border border-wood/25 bg-ivory-deep/40 p-5">
              <p className="text-sm leading-relaxed text-forest/65">This piece is made to your requirements. Tell us your preferred size, finish and quantity, and we will prepare a quotation before you commit.</p>
              <Link to={`/custom?product=${encodeURIComponent(product.name)}`} className="mt-4 inline-flex min-h-[52px] items-center justify-center bg-forest px-7 text-[0.74rem] uppercase tracking-[0.18em] text-ivory hover:bg-forest-deep">Request a quote</Link>
            </div>
          )}

          {!product.quote_only && <Link
            to={`/custom?product=${encodeURIComponent(product.name)}`}
            className="mt-4 inline-flex items-center gap-2 text-[0.75rem] uppercase tracking-[0.16em] text-wood hover:text-forest"
          >
            <Ruler className="h-4 w-4" /> Request custom dimensions
          </Link>}

          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello Woodline, I am interested in the ${product.name}.`)}`}
              target="_blank"
              rel="noreferrer"
              className="mt-4 ml-4 inline-flex items-center gap-2 text-[0.75rem] uppercase tracking-[0.16em] text-forest/60 hover:text-forest"
            >
              Ask on WhatsApp
            </a>
          )}

          <dl className="mt-10 divide-y divide-wood/20 border-y border-wood/25 text-sm">
            {[
              ['Materials', product.materials],
              ['Dimensions', product.dimensions],
              ['Lead time', product.lead_time],
              ['Reference', product.sku],
            ].filter(([, value]) => value).map(([label, value]) => (
              <div key={label} className="flex justify-between gap-6 py-3.5">
                <dt className="text-forest/45">{label}</dt>
                <dd className="text-right text-forest/80">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 flex items-start gap-3 bg-white/60 p-4 text-[0.8rem] leading-relaxed text-forest/60">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-wood" />
            <p>
              {settings.delivery_note ||
                'Delivery within Uganda is arranged after your order is confirmed. Our team will contact you with the timeline and cost for your location.'}
            </p>
          </div>

          {product.custom_options && (
            <p className="mt-4 text-[0.8rem] leading-relaxed text-forest/50">{product.custom_options}</p>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t border-wood/20 bg-ivory-deep/40">
          <div className="mx-auto max-w-[1400px] px-6 py-16 lg:px-10">
            <h2 className="font-display text-3xl text-forest">You may also like</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}