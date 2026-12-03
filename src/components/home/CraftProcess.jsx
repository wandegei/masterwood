import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Reveal from '@/components/site/Reveal';

const STEPS = [
  {
    step: 'Consultation',
    body: 'We visit, measure and listen — dimensions, storage needs, the light in the room.',
  },
  {
    step: 'Design & materials',
    body: 'Drawings, timber selection and finish samples are agreed before any cutting begins.',
  },
  {
    step: 'Handcrafting',
    body: 'The piece is built in our workshop with joinery, not shortcuts.',
  },
  {
    step: 'Delivery & fitting',
    body: 'Delivered, assembled and checked in place, with aftercare guidance.',
  },
];

export default function CraftProcess() {
  return (
    <section className="bg-forest text-ivory">
      <div className="mx-auto max-w-[1400px] px-6 py-20 lg:px-10 lg:py-28">
        <div className="grid gap-14 lg:grid-cols-[0.85fr_1.15fr]">
          <Reveal>
            <p className="label-caps text-gold">How we work</p>
            <h2 className="mt-4 font-display text-4xl leading-[1.08] sm:text-5xl">
              Four steps from
              <br />
              <span className="italic text-gold">idea to installation</span>
            </h2>
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-ivory/60">
              Whether it is a single dining table or a full interior fit-out, the process stays the
              same: careful measuring, honest materials, and a workshop that answers to you.
            </p>
            <Link
              to="/custom"
              className="group mt-8 inline-flex min-h-[52px] items-center gap-3 border border-gold/60 px-6 text-[0.72rem] uppercase tracking-[0.2em] text-gold transition-colors hover:bg-gold hover:text-forest"
            >
              Start a commission
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>

          <div className="grid gap-px bg-ivory/15 sm:grid-cols-2">
            {STEPS.map((item, index) => (
              <Reveal key={item.step} delay={index * 0.07} className="bg-forest p-7 lg:p-9">
                <p className="font-display text-3xl text-gold/70">0{index + 1}</p>
                <h3 className="mt-3 font-display text-[1.5rem] text-ivory">{item.step}</h3>
                <p className="mt-3 text-[0.85rem] leading-relaxed text-ivory/55">{item.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}