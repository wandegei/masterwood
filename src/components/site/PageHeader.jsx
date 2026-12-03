import Reveal from '@/components/site/Reveal';

export default function PageHeader({ eyebrow, title, description, children }) {
  return (
    <section className="border-b border-wood/20 bg-ivory-deep/40">
      <div className="mx-auto max-w-[1400px] px-6 py-14 lg:px-10 lg:py-20">
        <Reveal>
          {eyebrow && <p className="label-caps text-wood">{eyebrow}</p>}
          <h1 className="mt-4 max-w-3xl font-display text-4xl leading-[1.05] text-forest sm:text-5xl lg:text-[3.4rem]">
            {title}
          </h1>
          {description && (
            <p className="mt-5 max-w-xl text-[0.95rem] leading-relaxed text-forest/60">{description}</p>
          )}
          {children}
        </Reveal>
      </div>
    </section>
  );
}