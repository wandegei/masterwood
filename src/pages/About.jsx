import { Link } from 'react-router-dom';
import { Image } from '@/components/ui/image';
import PageHeader from '@/components/site/PageHeader';
import Reveal from '@/components/site/Reveal';
import CraftProcess from '@/components/home/CraftProcess';

const WORKSHOP_IMAGE =
  'https://xdkztbibypmaexvgsvib.supabase.co/storage/v1/object/public/project-images/WhatsApp%20Image%202026-12-04%20at%204.53.36%20PM.jpeg';
const DRAWINGS_IMAGE =
  'https://xdkztbibypmaexvgsvib.supabase.co/storage/v1/object/public/project-images/WhatsApp%20Image%202026-12-04%20at%204.57.39%20PM.jpeg';

const VALUES = [
  {
    title: 'Honest materials',
    body: 'Solid timber and fittings we would put in our own homes. We tell you what a piece is made of, plainly.',
  },
  {
    title: 'Measured, not guessed',
    body: 'Dimensions come from your room, not a catalogue. If something will not fit, we say so before cutting.',
  },
  {
    title: 'Built to be repaired',
    body: 'Joinery that can be tightened, refinished and lived with — furniture that stays useful for years.',
  },
  {
    title: 'Local craft',
    body: 'Designed, built and finished in Uganda, with timber sourced and handled with care.',
  },
];

export default function About() {
  return (
    <>
      <PageHeader
        eyebrow="About Woodline"
        title="A workshop built on measured, careful work"
        description="Woodline Interiors is a Ugandan furniture and interior fittings business. We build ready-made pieces, made-to-order furniture and complete joinery for homes, offices and hospitality spaces."
      />

      <section className="mx-auto max-w-[1400px] px-6 py-16 lg:px-10 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <Reveal>
            <div className="aspect-[4/3] overflow-hidden bg-ivory-deep">
              <Image src={WORKSHOP_IMAGE} alt="Tools and a chair frame on the Woodline workbench" fittingType="fill" className="h-full w-full object-cover" />
            </div>
          </Reveal>
          <Reveal delay={0.08} className="space-y-5 text-[0.95rem] leading-relaxed text-forest/70">
            <p>
              Every Woodline piece begins on paper: a measured drawing, a timber choice, a finish agreed with
              the person who will live with it. That drawing then goes to a workbench where it is cut, joined,
              sanded and finished by hand.
            </p>
            <p>
              We work with mahogany, teak, walnut and other hardwoods, and we are as comfortable building a
              single dining table as we are fitting out a reception, a boardroom or a full home.
            </p>
            <p>
              Our approach is deliberately simple: agree the details in writing, use timber that will last,
              and deliver on what we promised.
            </p>
            <Link
              to="/custom"
              className="inline-flex min-h-12 items-center border border-forest px-6 text-[0.72rem] uppercase tracking-[0.18em] text-forest transition-colors hover:bg-forest hover:text-ivory"
            >
              Start a commission
            </Link>
          </Reveal>
        </div>
      </section>

      <section className="border-y border-wood/20 bg-ivory-deep/50">
        <div className="mx-auto grid max-w-[1400px] gap-12 px-6 py-16 lg:grid-cols-[0.8fr_1.2fr] lg:px-10 lg:py-24">
          <Reveal>
            <p className="label-caps text-wood">What we stand for</p>
            <h2 className="mt-4 font-display text-4xl leading-[1.08] text-forest sm:text-5xl">
              Craft is a set of
              <br />
              <span className="italic">decisions</span>
            </h2>
            <div className="mt-8 aspect-[3/2] overflow-hidden bg-ivory">
              <Image src={DRAWINGS_IMAGE} alt="Wooden cabinet and finished furniture in the Woodline portfolio" fittingType="fill" className="h-full w-full object-cover" />
            </div>
          </Reveal>

          <div className="grid gap-px bg-wood/20 sm:grid-cols-2">
            {VALUES.map((value) => (
              <div key={value.title} className="bg-ivory p-7">
                <h3 className="font-display text-[1.45rem] text-forest">{value.title}</h3>
                <p className="mt-3 text-[0.85rem] leading-relaxed text-forest/60">{value.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-6 py-16 lg:px-10 lg:py-20">
        <div className="grid gap-10 border border-wood/25 bg-white/50 p-8 lg:grid-cols-2 lg:p-12">
          <div>
            <p className="label-caps text-wood">Our mission</p>
            <h2 className="mt-4 font-display text-3xl leading-snug text-forest lg:text-4xl">
              To make well-built furniture accessible to Ugandan homes and businesses, without compromising
              on material or detail.
            </h2>
          </div>
          <div className="space-y-4 text-[0.9rem] leading-relaxed text-forest/65">
            <p>
              Good furniture should not be a compromise between what a room needs and what a workshop can
              deliver. We build to the room: the awkward corner, the low window, the table that has to seat
              everyone at Christmas.
            </p>
            <p>
              For trade and commercial clients we work from drawings and programmes, coordinate with
              contractors, and deliver phased so a site can keep moving.
            </p>
          </div>
        </div>
      </section>

      <CraftProcess />
    </>
  );
}