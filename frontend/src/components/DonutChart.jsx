import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { compactMoney } from "../utils/format";

/** Category split donut. items: [{name, value, color}] */
export default function DonutChart({ items = [] }) {
  const empty = items.length === 0;
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={empty ? [{ name: "None", value: 1, color: "#e7e5e4" }] : items}
            dataKey="value"
            nameKey="name"
            innerRadius={64}
            outerRadius={94}
            paddingAngle={2}
            strokeWidth={0}
          >
            {(empty ? [{ color: "#e7e5e4" }] : items).map((entry, i) => (
              <Cell key={i} fill={entry.color} />
            ))}
          </Pie>
          {!empty && (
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
          )}
          {!empty && <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />}
        </PieChart>
      </ResponsiveContainer>
      {empty && (
        <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-faint">
          Nothing recorded yet
        </p>
      )}
    </div>
  );
}
