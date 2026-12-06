import type { SizeChartRow } from "@/lib/catalog/types";

function range([min, max]: [number | null, number | null]) {
  if (min == null && max == null) return "—";
  if (min != null && max != null) return `${min}–${max}`;
  return String(min ?? max);
}

/** Body measurements per size, in centimetres, from the Size table. */
export function SizeChart({ rows }: { rows: SizeChartRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[22rem] border-collapse text-left text-sm">
        <caption className="sr-only">Body measurements in centimetres</caption>
        <thead>
          <tr className="border-b border-charcoal/20 text-[0.68rem] uppercase tracking-[0.14em] text-muted">
            <th scope="col" className="py-3 pr-4 font-medium">Size</th>
            <th scope="col" className="py-3 pr-4 font-medium">Bust (cm)</th>
            <th scope="col" className="py-3 pr-4 font-medium">Waist (cm)</th>
            <th scope="col" className="py-3 font-medium">Hips (cm)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="border-b border-line">
              <th scope="row" className="py-3 pr-4 font-medium text-charcoal">{r.name}</th>
              <td className="py-3 pr-4 text-charcoal">{range(r.bust)}</td>
              <td className="py-3 pr-4 text-charcoal">{range(r.waist)}</td>
              <td className="py-3 text-charcoal">{range(r.hips)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function MeasuringTips() {
  return (
    <ul className="space-y-3 text-sm leading-relaxed text-muted">
      <li><span className="font-medium text-charcoal">Bust:</span> measure around the fullest part of your chest, keeping the tape level under your arms.</li>
      <li><span className="font-medium text-charcoal">Waist:</span> measure around your natural waistline, the narrowest part of your torso.</li>
      <li><span className="font-medium text-charcoal">Hips:</span> stand with feet together and measure around the fullest part of your hips.</li>
      <li>Between two sizes? Choose the larger size for a relaxed fit, or the smaller for a closer, bodycon fit.</li>
    </ul>
  );
}
