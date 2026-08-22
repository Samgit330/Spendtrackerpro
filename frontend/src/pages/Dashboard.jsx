import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownLeft, ArrowUpRight, PiggyBank, Wallet } from "@phosphor-icons/react";
import client from "../api/client";
import { useAuth } from "../context/AuthContext";
import StatCard from "../components/StatCard";
import AlertBanner from "../components/AlertBanner";
import TrendChart from "../components/TrendChart";
import DonutChart from "../components/DonutChart";
import PredictionCard from "../components/PredictionCard";
import { CHART, currentMonth, formatDate, formatMoney, monthLabel } from "../utils/format";

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-9 w-56 animate-pulse rounded-xl bg-line/70" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card h-[92px] animate-pulse p-5" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card h-[340px] animate-pulse lg:col-span-2" />
        <div className="card h-[340px] animate-pulse" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-[320px] animate-pulse rounded-2xl bg-line/50 lg:col-span-1" />
        <div className="card h-[320px] animate-pulse lg:col-span-2" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const cur = user?.currency ?? "INR";
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState(null);
  const [prediction, setPrediction] = useState(null);

  useEffect(() => {
    const year = month.slice(0, 4);
    let live = true;
    Promise.all([
      client.get("/analytics/summary", { params: { month } }),
      client.get("/analytics/category-breakdown", { params: { month } }),
      client.get("/analytics/monthly-trend", { params: { year } }),
      client.get("/budgets/alerts", { params: { month } }),
      client.get("/transactions", { params: { page_size: 5, page: 1 } }),
    ]).then(([summary, breakdown, trend, alerts, recent]) => {
      if (!live) return;
      setData({
        summary: summary.data,
        breakdown: breakdown.data.items,
        trend: trend.data.items,
        alerts: alerts.data,
        recent: recent.data.items,
      });
    }).catch(console.error);
    return () => { live = false; };
  }, [month]);

  useEffect(() => {
    client.get("/predictions/next-month").then((r) => setPrediction(r.data)).catch(() => {});
  }, []);

  if (!data) return <DashboardSkeleton />;
  const { summary, breakdown, trend, alerts, recent } = data;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Good to see you, {user?.name.split(" ")[0]}.
          </h1>
          <p className="mt-1 text-sm text-muted">Your money for {monthLabel(month)}.</p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="sr-only">Month</span>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value || currentMonth())}
            className="input w-auto"
          />
        </label>
      </header>

      <AlertBanner alerts={alerts} />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Income" kind="pos" icon={ArrowDownLeft} value={formatMoney(summary.income, cur)} sub={monthLabel(month)} />
        <StatCard title="Expenses" kind="neg" icon={ArrowUpRight} value={formatMoney(summary.expense, cur)} sub={`${summary.transactions_count} transactions`} />
        <StatCard title="Balance" kind={summary.balance >= 0 ? "accent" : "neg"} icon={Wallet} value={formatMoney(summary.balance, cur)} sub="Income minus expenses" />
        <StatCard title="Savings rate" kind="warn" icon={PiggyBank} value={`${summary.savings_rate}%`} sub="Share of income kept" />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-4 text-sm font-semibold tracking-tight">Income vs expense, {month.slice(0, 4)}</h2>
          <TrendChart data={trend} />
        </div>
        <div className="card p-5">
          <h2 className="mb-1 text-sm font-semibold tracking-tight">Where it went</h2>
          <p className="mb-2 text-xs text-faint">{monthLabel(month)}, by category</p>
          <DonutChart items={breakdown} />
        </div>
      </section>

      <section className="grid items-start gap-4 lg:grid-cols-3">
        <PredictionCard prediction={prediction} />

        <div className="card overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between px-5 pb-1 pt-5">
            <h2 className="text-sm font-semibold tracking-tight">Recent activity</h2>
            <Link to="/transactions" className="text-xs font-semibold text-accent hover:underline">
              View all
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">
              Nothing logged yet. Add your first transaction to get started.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t.description || t.category?.name || "Transaction"}</p>
                    <p className="mt-0.5 text-xs text-faint">
                      {formatDate(t.tx_date)} · {t.category?.name ?? "Uncategorized"}
                    </p>
                  </div>
                  <span className={`shrink-0 font-mono text-sm font-semibold tabular-nums ${t.type === "income" ? "text-pos" : "text-neg"}`}>
                    {t.type === "income" ? "+" : "-"}{formatMoney(t.amount, cur)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
