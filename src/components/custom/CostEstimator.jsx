import { useMemo, useState } from 'react';
import SheetSelect from '@/components/site/SheetSelect';
import { formatUGX } from '@/lib/format';

// Rough per-cubic-metre timber rates in UGX. These are indicative only — every
// commission is quoted in writing once dimensions and detail are confirmed.
const MATERIALS = [
  { value: 'pine', label: 'Pine', rate: 1800000 },
  { value: 'mahogany', label: 'Mahogany', rate: 3200000 },
  { value: 'mvule', label: 'Mvule', rate: 3800000 },
  { value: 'walnut', label: 'Walnut', rate: 4500000 },
  { value: 'teak', label: 'Teak', rate: 5200000 },
];

const WORKSHOP_FEE = 350000;
const MIN_PRICE = 600000;

export default function CostEstimator() {
  const [material, setMaterial] = useState('mahogany');
  const [w, setW] = useState('120');
  const [d, setD] = useState('60');
  const [h, setH] = useState('75');

  const range = useMemo(() => {
    const width = Math.max(1, Number(w) || 0);
    const depth = Math.max(1, Number(d) || 0);
    const height = Math.max(1, Number(h) || 0);
    const volume = (width * depth * height) / 1_000_000; // cubic metres
    const rate = MATERIALS.find((m) => m.value === material)?.rate || 3000000;
    const base = rate * volume + WORKSHOP_FEE;
    const low = Math.max(MIN_PRICE, Math.round((base * 0.85) / 10000) * 10000);
    const high = Math.max(Math.round((base * 1.2) / 10000) * 10000, low + 50000);
    return { low, high };
  }, [material, w, d, h]);

  return (
    <section className="mx-auto max-w-[1400px] px-6 py-12 lg:px-10">
      <div className="border border-wood/25 bg-ivory-deep/40 p-6 lg:p-8">
        <p className="label-caps text-wood">Cost estimator</p>
        <h2 className="mt-2 font-display text-3xl text-forest">A rough idea of budget</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-forest/60">
          Choose your timber and approximate dimensions for an indicative price range. Every
          commission is quoted in writing before any work begins — this is a guide, not a quotation.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <span className="field-label">Material</span>
            <div className="mt-2">
              <SheetSelect
                value={material}
                onChange={setMaterial}
                options={MATERIALS}
                label="Material"
                ariaLabel="Choose material"
              />
            </div>
          </div>
          <Dim label="Width (cm)" value={w} onChange={setW} />
          <Dim label="Depth (cm)" value={d} onChange={setD} />
          <Dim label="Height (cm)" value={h} onChange={setH} />
        </div>

        <div className="mt-6 border-t border-wood/25 pt-6">
          <p className="text-[0.7rem] uppercase tracking-[0.18em] text-forest/45">Estimated range</p>
          <p className="mt-2 font-display text-3xl text-forest">
            {formatUGX(range.low)} <span className="text-forest/40">–</span> {formatUGX(range.high)}
          </p>
          <p className="mt-2 text-[0.75rem] text-forest/45">
            Based on timber, size and standard joinery. Detail, finish and hardware can change the final price.
          </p>
        </div>
      </div>
    </section>
  );
}

function Dim({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <input
        type="number"
        min="1"
        inputMode="numeric"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 min-h-12 w-full border border-wood/30 bg-white/70 px-3 text-sm text-forest focus:border-forest/50 focus:outline-none"
      />
    </label>
  );
}