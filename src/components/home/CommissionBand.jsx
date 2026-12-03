import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Reveal from '@/components/site/Reveal';

export default function CommissionBand() {
  return (
    <section className="bg-forest-deep text-ivory">
      <div className="mx-auto max-w-[1400px] px-6 py-20 lg:px-10 lg:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-[1.25fr_0.75fr]">
          <Reveal>
            <p className="label-caps text-gold">Made to your dimensions</p>
            <h2 className="mt-4 max-w-2xl font-display text-4xl leading-[1.06] sm:text-5xl lg:text-[3.4rem]">
              Bring us a drawing, a photograph, or simply a room that needs solving.
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="lg:justify-self-end">
            <p className="max-w-sm text-sm leading-relaxed text-ivory/60">
              Send your dimensions, preferred timber and budget. We reply with a written quotation
              and a proposed timeline before any work begins.
            </p>
            <Link
              to="/custom"
              className="group mt-7 inline-flex min-h-[52px] items-center gap-3 bg-gold px-7 text-[0.74rem] uppercase tracking-[0.2em] text-forest transition-colors hover:bg-gold-deep"
            >
              Request a quotation
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}