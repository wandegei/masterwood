import Reveal from '@/components/site/Reveal';

const POINTS = [
  {
    title: 'Designed for the room',
    body: 'Every piece starts with a measurement visit and a conversation about how the room is actually used.',
  },
  {
    title: 'Built from solid timber',
    body: 'Hardwood frames and joinery, selected and seasoned before it reaches the workbench.',
  },
  {
    title: 'Finished by hand',
    body: 'Sanded, oiled and checked in the workshop before delivery and installation.',
  },
];

export default function Pillars() {
  return (
    <section className="border-b border-wood/20 bg-ivory">
      <div className="mx-auto grid max-w-[1400px] divide-y divide-wood/20 px-6 sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:px-10">
        {POINTS.map((point, index) => (
          <Reveal
            key={point.title}
            delay={index * 0.08}
            className="px-2 py-12 sm:px-8 lg:px-10 lg:py-16"
          >
            <p className="label-caps text-wood">0{index + 1}</p>
            <h3 className="mt-4 font-display text-[1.6rem] leading-snug text-forest">{point.title}</h3>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-forest/60">{point.body}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}