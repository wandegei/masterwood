import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Image } from '@/components/ui/image';

const HERO_IMAGE =
  'https://xdkztbibypmaexvgsvib.supabase.co/storage/v1/object/public/project-images/WhatsApp%20Image%202026-12-04%20at%204.53.36%20PM.jpeg';

const PILLARS = ['Solid hardwood', 'Made to order', 'Trade & commercial'];

export default function Hero() {
  return (
    <section className="relative bg-forest">
      <div className="mx-auto grid max-w-[1400px] lg:grid-cols-[1.02fr_1fr]">
        <div className="relative min-h-[380px] overflow-hidden lg:min-h-[720px]">
          <Image
            src={HERO_IMAGE}
            alt="A carpenter's hands planing a length of mahogany in the Woodline workshop"
            fittingType="fill"
            className="h-full w-full object-cover"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/70 via-transparent to-transparent" />
          <p className="absolute bottom-6 left-6 label-caps text-ivory/80 lg:bottom-10 lg:left-10">
            The workshop · Uganda
          </p>
        </div>

        <div className="relative flex flex-col justify-center px-6 pb-14 pt-12 sm:px-10 lg:px-16 lg:py-24">
          <div className="absolute right-6 top-8 hidden h-24 w-px bg-gold/40 lg:block" />
          <p className="label-caps text-gold">Furniture · Joinery · Interiors</p>

          <h1 className="mt-6 font-display text-[2.7rem] leading-[1.02] text-ivory sm:text-6xl lg:text-[4.15rem]">
            Craftsmanship
            <br />
            Meets Modern
            <br />
            <span className="italic text-gold">Living.</span>
          </h1>

          <p className="mt-7 max-w-md text-[0.98rem] leading-relaxed text-ivory/65">
            Woodline Interiors designs and builds solid timber furniture and interior fittings for
            homes and businesses across Uganda — made to your dimensions, finished by hand.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              to="/shop"
              className="group inline-flex min-h-[52px] items-center justify-center gap-3 bg-gold px-7 text-[0.74rem] uppercase tracking-[0.2em] text-forest transition-colors hover:bg-gold-deep"
            >
              Explore the collection
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              to="/custom"
              className="inline-flex min-h-[52px] items-center justify-center border border-ivory/30 px-7 text-[0.74rem] uppercase tracking-[0.2em] text-ivory transition-colors hover:border-gold hover:text-gold"
            >
              Commission a piece
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-3 gap-4 border-t border-ivory/15 pt-6">
            {PILLARS.map((item) => (
              <p key={item} className="text-[0.66rem] uppercase leading-relaxed tracking-[0.16em] text-ivory/50">
                {item}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}