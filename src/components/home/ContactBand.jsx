import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react';
import Reveal from '@/components/site/Reveal';

export default function ContactBand({ settings = {} }) {
  const rows = [
    { icon: Phone, label: 'Telephone', value: settings.phone, href: settings.phone ? `tel:${settings.phone}` : null },
    { icon: Mail, label: 'Email', value: settings.email, href: settings.email ? `mailto:${settings.email}` : null },
    { icon: MapPin, label: 'Showroom', value: settings.address, href: null },
  ];

  return (
    <section className="mx-auto max-w-[1400px] px-6 py-20 lg:px-10 lg:py-28">
      <div className="grid gap-12 lg:grid-cols-[1fr_1fr]">
        <Reveal>
          <p className="label-caps text-wood">Talk to the workshop</p>
          <h2 className="mt-4 max-w-lg font-display text-4xl leading-[1.08] text-forest sm:text-5xl">
            Tell us about the piece you have in mind
          </h2>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-forest/60">
            Send a message with your room, measurements and budget. We will come back with options,
            timber recommendations and a quotation in Uganda Shillings.
          </p>
          <Link
            to="/contact"
            className="group mt-8 inline-flex min-h-[52px] items-center gap-3 bg-forest px-7 text-[0.74rem] uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-forest-deep"
          >
            Send an enquiry
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="divide-y divide-wood/25 border-y border-wood/25">
            {rows.map((row) => {
              const Icon = row.icon;
              const content = (
                <>
                  <Icon className="mt-1 h-4 w-4 shrink-0 text-wood" strokeWidth={1.5} />
                  <div>
                    <p className="label-caps text-[0.6rem] text-forest/40">{row.label}</p>
                    <p className="mt-1 text-forest/80">
                      {row.value || <span className="text-forest/35">To be added by the business</span>}
                    </p>
                  </div>
                </>
              );
              return row.href ? (
                <a key={row.label} href={row.href} className="flex gap-4 py-5 transition-colors hover:bg-white/50">
                  {content}
                </a>
              ) : (
                <div key={row.label} className="flex gap-4 py-5">
                  {content}
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}