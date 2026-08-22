import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { Brain } from "@phosphor-icons/react";
import { compactMoney, formatMoney } from "../utils/format";

const BADGE = {
  good: { text: "Strong fit", cls: "border-emerald-400/40 text-emerald-300" },
  moderate: { text: "Fair fit", cls: "border-amber-400/40 text-amber-300" },
  low: { text: "Weak fit", cls: "border-stone-500/60 text-stone-400" },
};

/**
 * Forecast panel. A constant ink surface in both themes keeps the
 * chart contrast stable; accent is the only color on it.
 */
export default function PredictionCard({ prediction }) {
  if (!prediction || prediction.predicted_total == null) return null;

  const chartData = [
    ...prediction.history.slice(-5).map((h) => ({
      name: h.month.split(" ")[0],
      total: h.total,
      kind: "actual",
    })),
    { name: "Next", total: prediction.predicted_total, kind: "forecast" },
  ];
  const badge = BADGE[prediction.confidence?.label] ?? BADGE.low;

  return (
    <section className="relative overflow-hidden rounded-2xl bg-stone-950 p-6 text-stone-100">
      <header className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-widest text-emerald-400">
            <Brain size={14} weight="duotone" /> Forecast
          </p>
          <p className="mt-2 text-sm text-stone-400">
            Projected spending for {prediction.next_month}
          </p>
          <p className="mt-1 font-mono text-3xl font-semibold tabular-nums">
            {formatMoney(prediction.predicted_total)}
          </p>
        </div>
        <span className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold ${badge.cls}`}>
          {badge.text}
          {prediction.confidence?.r2 != null ? ` R²${prediction.confidence.r2.toFixed(2)}` : ""}
        </span>
      </header>

      <div className="h-28">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: "#a8a29e", fontFamily: "JetBrains Mono Variable" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.06)" }}
              formatter={(v) => formatMoney(v)}
              contentStyle={{ borderRadius: 12, border: "none", background: "#292524", color: "#fafaf9", fontSize: 12 }}
            />
            <Bar dataKey="total" radius={[6, 6, 0, 0]} barSize={24}>
              {chartData.map((d, i) => (
                <Cell key={i} fill={d.kind === "forecast" ? "#34d399" : "#44403c"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {!!prediction.categories.length && (
        <ul className="mt-4 flex flex-wrap gap-2 border-t border-stone-800 pt-4">
          {prediction.categories.slice(0, 3).map((c) => (
            <li
              key={c.name}
              className="rounded-full bg-stone-900 px-3 py-1.5 text-xs text-stone-300"
            >
              <span className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ backgroundColor: c.color }} />
              {c.name} <b className="font-mono tabular-nums">{compactMoney(c.predicted)}</b>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 text-xs leading-relaxed text-stone-500">{prediction.message}</p>
    </section>
  );
}
