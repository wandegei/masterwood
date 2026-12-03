import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '@/components/site/PageHeader';
import { useSiteSettings } from '@/lib/SiteSettingsContext';

const TABS = [
  { key: 'delivery', label: 'Delivery', field: 'policy_delivery' },
  { key: 'returns', label: 'Returns', field: 'policy_returns' },
  { key: 'refunds', label: 'Refunds', field: 'policy_refunds' },
  { key: 'warranty', label: 'Warranty', field: 'policy_warranty' },
  { key: 'privacy', label: 'Privacy', field: 'policy_privacy' },
  { key: 'terms', label: 'Terms', field: 'policy_terms' },
];

const FALLBACK = {
  delivery:
    'Delivery is arranged for each order. Timing, access requirements and cost are confirmed with you in writing once your order is placed and paid for. Furniture is checked with you on arrival.',
  returns:
    'If a piece is faulty or does not match the agreed specification, contact us as soon as you receive it and we will arrange a repair, replacement or refund. Made-to-order and custom pieces are built to your measurements, so they are only returnable where they are faulty or not as agreed.',
  refunds:
    'Where a refund is agreed, it is paid back through the same channel used for payment. Any agreed deductions (for example delivery already completed) are explained before the refund is processed.',
  warranty:
    'Our furniture is built to be used. Structural joinery is guaranteed against manufacturing defects, and we will repair or make right anything that fails because of our work. Damage from misuse, water, direct sun or unauthorised alterations is not covered. Warranty terms for your specific piece are confirmed in your quotation.',
  privacy:
    'We collect the details you give us — name, phone, email, delivery address and project notes — only to quote, build, deliver and invoice your order. Reference photographs you send are stored privately and seen only by our team. We do not sell your data. Ask us at any time to see, correct or delete the information you have given us.',
  terms:
    'All prices are quoted in Uganda Shillings and are valid for the period stated on the quotation. An order is confirmed once we have agreed the specification and received any required deposit. Made-to-order work is scheduled only after that agreement. Photographs and drawings remain the property of Woodline Interiors.',
};

export default function Policies() {
  const [params, setParams] = useSearchParams();
  const settings = useSiteSettings();
  const activeKey = params.get('tab') && TABS.some((tab) => tab.key === params.get('tab')) ? params.get('tab') : 'delivery';
  const activeTab = TABS.find((tab) => tab.key === activeKey);
  const faqs = Array.isArray(settings.faqs) ? settings.faqs.filter((item) => item?.question) : [];

  const content = settings[activeTab.field] || FALLBACK[activeTab.key];

  return (
    <>
      <PageHeader
        eyebrow="Policies & FAQs"
        title="How we work, in plain terms"
        description="These pages explain delivery, returns, payment and privacy. Anything agreed in a written quotation takes precedence."
      />

      <section className="mx-auto max-w-[1400px] px-6 py-14 lg:px-10 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.32fr_0.68fr]">
          <nav className="h-fit border border-wood/25 bg-white/50 lg:sticky lg:top-36" aria-label="Policies">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setParams({ tab: tab.key }, { replace: true })}
                aria-current={activeKey === tab.key}
                className={`block w-full border-b border-wood/15 px-5 py-4 text-left text-[0.75rem] uppercase tracking-[0.16em] transition-colors last:border-b-0 ${
                  activeKey === tab.key ? 'bg-forest text-ivory' : 'text-forest/65 hover:bg-forest/5 hover:text-forest'
                }`}
              >
                {tab.label}
              </button>
            ))}
            <a
              href="#faqs"
              className="block px-5 py-4 text-left text-[0.75rem] uppercase tracking-[0.16em] text-forest/65 hover:text-forest"
            >
              FAQs
            </a>
          </nav>

          <div>
            <article className="border border-wood/25 bg-white/60 p-7 text-[0.92rem] leading-relaxed text-forest/70 lg:p-10">
              <h2 className="font-display text-3xl text-forest">{activeTab.label}</h2>
              <div className="mt-5 space-y-4 whitespace-pre-line">{content}</div>
              <p className="mt-8 border-t border-wood/20 pt-4 text-[0.75rem] text-forest/40">
                Questions about this policy?{' '}
                <Link to="/contact" className="text-forest underline">Contact the workshop</Link>.
              </p>
            </article>

            <div id="faqs" className="mt-12">
              <h2 className="font-display text-3xl text-forest">Frequently asked</h2>
              {faqs.length ? (
                <div className="mt-6 divide-y divide-wood/20 border-y border-wood/25">
                  {faqs.map((item) => (
                    <details key={item.question} className="group py-5">
                      <summary className="flex cursor-pointer items-center justify-between gap-4 text-[0.95rem] text-forest marker:hidden">
                        {item.question}
                        <span className="text-wood transition-transform group-open:rotate-45">+</span>
                      </summary>
                      <p className="mt-3 max-w-2xl text-[0.88rem] leading-relaxed text-forest/60">{item.answer}</p>
                    </details>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-forest/55">
                  Our FAQs are being prepared. In the meantime, send us your question and we will answer it
                  directly.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}