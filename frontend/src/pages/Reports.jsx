import { useEffect, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { DownloadSimple } from "@phosphor-icons/react";
import client from "../api/client";
import DonutChart from "../components/DonutChart";
import TrendChart from "../components/TrendChart";
import { CHART, compactMoney, currentMonth, monthLabel } from "../utils/format";

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: "1px solid rgb(var(--c-line))",
  background: "rgb(var(--c-surface))",
  color: "rgb(var(--c-ink))",
  fontSize: 12,
};

export default function Reports() {
  const year = Number(currentMonth().slice(0, 4));
  const years = Array.from({ length: 4 }, (_, i) => year - i);
  const [selectedYear, setSelectedYear] = useState(year);
  const [trend, setTrend] = useState([]);
  const [breakdownMonth, setBreakdownMonth] = useState(currentMonth());
  const [breakdown, setBreakdown] = useState([]);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    client.get("/analytics/monthly-trend", { params: { year: selectedYear } })
      .then((r) => setTrend(r.data.items)).catch(console.error);
  }, [selectedYear]);

  useEffect(() => {
    client.get("/analytics/category-breakdown", { params: { month: breakdownMonth } })
      .then((r) => setBreakdown(r.data.items)).catch(console.error);
  }, [breakdownMonth]);

  const exportCSV = async () => {
    setDownloading(true);
    try {
      const res = await client.get("/reports/export.csv", {
        params: { start_date: `${selectedYear}-01-01`, end_date: `${selectedYear}-12-31` },
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `transactions_${selectedYear}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
          <p className="mt-1 text-sm text-muted">Yearly overview and a downloadable record of everything.</p>
        </div>
        <div className="flex gap-2">
          <select
            aria-label="Year"
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="input w-auto"
          >
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <button onClick={exportCSV} disabled={downloading} className="btn-primary">
            <DownloadSimple size={16} weight="bold" /> {downloading ? "Preparing" : "Export CSV"}
          </button>
        </div>
      </header>

      <section className="card p-5">
        <h2 className="mb-4 text-sm font-semibold tracking-tight">Monthly overview, {selectedYear}</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={trend}>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: CHART.tick }} axisLine={false} tickLine={false} />
            <YAxis
              tick={{ fontSize: 12, fill: CHART.tick, fontFamily: "JetBrains Mono Variable" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => compactMoney(v)}
              width={52}
            />
            <Tooltip formatter={(v) => compactMoney(v)} contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgb(var(--c-line) / 0.4)" }} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="income" name="Income" fill={CHART.pos} radius={[6, 6, 0, 0]} maxBarSize={26} />
            <Bar dataKey="expense" name="Expense" fill={CHART.neg} radius={[6, 6, 0, 0]} maxBarSize={26} />
          </BarChart>
        </ResponsiveContainer>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-tight">Category split</h2>
            <input
              type="month"
              aria-label="Breakdown month"
              value={breakdownMonth}
              onChange={(e) => e.target.value && setBreakdownMonth(e.target.value)}
              className="input w-auto !py-1.5 text-xs"
            />
          </div>
          <p className="mb-2 text-xs text-faint">{monthLabel(breakdownMonth)}</p>
          <DonutChart items={breakdown} />
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-sm font-semibold tracking-tight">Net position by month, {selectedYear}</h2>
          <TrendChart
            series={[
              { key: "income", name: "Surplus months", color: CHART.pos },
              { key: "expense", name: "Deficit months", color: CHART.neg },
            ]}
            data={trend.map((t) => ({
              ...t,
              income: Math.max(t.income - t.expense, 0),
              expense: Math.max(t.expense - t.income, 0),
            }))}
          />
          <p className="mt-3 text-center text-xs text-faint">
            Green marks how much was kept in surplus months; red marks the overshoot in deficit ones.
          </p>
        </div>
      </section>
    </div>
  );
}
