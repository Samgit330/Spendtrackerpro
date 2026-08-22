import {
  Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { CHART, compactMoney } from "../utils/format";

/**
 * Two-series area chart. Defaults to income vs expense;
 * Reports reuses it for the net-savings view with custom labels.
 */
export default function TrendChart({ data = [], series }) {
  const s = series ?? [
    { key: "income", name: "Income", color: CHART.pos },
    { key: "expense", name: "Expense", color: CHART.neg },
  ];

  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 10, right: 8, left: -8, bottom: 0 }}>
        <defs>
          {s.map((it) => (
            <linearGradient key={it.key} id={`g-${it.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={it.color} stopOpacity={0.25} />
              <stop offset="100%" stopColor={it.color} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} vertical={false} />
        <XAxis dataKey="month" tick={{ fontSize: 12, fill: CHART.tick }} axisLine={false} tickLine={false} />
        <YAxis
          tick={{ fontSize: 12, fill: CHART.tick, fontFamily: "JetBrains Mono Variable" }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => compactMoney(v)}
          width={52}
        />
        <Tooltip
          formatter={(v) => compactMoney(v)}
          contentStyle={{
            borderRadius: 12,
            border: "1px solid rgb(var(--c-line))",
            background: "rgb(var(--c-surface))",
            color: "rgb(var(--c-ink))",
            fontSize: 12,
          }}
        />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        {s.map((it) => (
          <Area
            key={it.key}
            type="monotone"
            dataKey={it.key}
            name={it.name}
            stroke={it.color}
            strokeWidth={2}
            fill={`url(#g-${it.key})`}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}
