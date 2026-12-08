import { Link } from 'react-router-dom';
import { Image } from '@/components/ui/image';
import { formatUGX, AVAILABILITY } from '@/lib/format';

export default function ProductCard({ product, priority = false }) {
  const availability = AVAILABILITY[product.availability] || AVAILABILITY.in_stock;
  const image = product.images?.[0] || product.image_url;

  return (
    <Link
      to={`/product/${product.slug}`}
      className="group flex flex-col border border-wood/25 bg-white/60 transition-all duration-500 hover:border-forest/40 hover:bg-white"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-ivory-deep">
        {image ? (
          <Image
            src={image}
            alt={product.name}
            fittingType="fill"
            className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            loading={priority ? 'eager' : 'lazy'}
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-ivory-deep to-gold/20">
            <span className="font-display text-lg text-forest/40">{product.name}</span>
          </div>
        )}
        <span
          className={`absolute left-0 top-0 px-3 py-1.5 text-[0.6rem] uppercase tracking-[0.18em] ${availability.tone}`}
        >
          {availability.label}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-5">
        {product.category && (
          <p className="label-caps text-[0.6rem] text-wood">{product.category}</p>
        )}
        <h3 className="mt-2 font-display text-[1.35rem] leading-snug text-forest transition-colors group-hover:text-forest-deep">
          {product.name}
        </h3>
        {product.materials && (
          <p className="mt-1 text-[0.8rem] text-forest/50">{product.materials}</p>
        )}
        <div className="mt-auto flex items-end justify-between pt-5">
          <p className="text-[0.95rem] tracking-wide text-forest">{product.quote_only ? 'Price on request' : formatUGX(product.price_ugx)}</p>
          <span className="text-[0.62rem] uppercase tracking-[0.18em] text-forest/45 transition-colors group-hover:text-gold-deep">
            View
          </span>
        </div>
      </div>
    </Link>
  );
}