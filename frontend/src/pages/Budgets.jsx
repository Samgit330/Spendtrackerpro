import { useCallback, useEffect, useState } from "react";
import { Plus, Target, Trash } from "@phosphor-icons/react";
import client, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import Modal from "../components/Modal";
import { currentMonth, formatMoney, monthLabel } from "../utils/format";

const BAR = { ok: "#10b981", warning: "#f59e0b", exceeded: "#f43f5e" };
const BADGE = {
  ok: "border-pos/25 bg-pos/10 text-pos",
  warning: "border-warn/30 bg-warn/10 text-warn",
  exceeded: "border-neg/25 bg-neg/10 text-neg",
};

export default function Budgets() {
  const { user } = useAuth();
  const cur = user?.currency ?? "INR";

  const [month, setMonth] = useState(currentMonth());
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ category_id: "", limit_amount: "" });
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [b, c] = await Promise.all([
        client.get("/budgets", { params: { month } }),
        client.get("/categories", { params: { type: "expense" } }),
      ]);
      setBudgets(b.data);
      setCategories(c.data);
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await client.post("/budgets", {
        category_id: Number(form.category_id),
        month,
        limit_amount: Number(form.limit_amount),
      });
      setShowModal(false);
      setForm({ category_id: "", limit_amount: "" });
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const remove = async (b) => {
    if (!window.confirm(`Remove the budget for "${b.category.name}"?`)) return;
    await client.delete(`/budgets/${b.id}`);
    load();
  };

  const unbudgeted = categories.filter((c) => !budgets.some((b) => b.category.id === c.id));

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Budgets</h1>
          <p className="mt-1 text-sm text-muted">Monthly limits per category. Alerts fire at 80% and past 100%.</p>
        </div>
        <div className="flex gap-2">
          <input
            type="month"
            aria-label="Budget month"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            className="input w-auto"
          />
          <button
            onClick={() => setShowModal(true)}
            disabled={!unbudgeted.length}
            title={unbudgeted.length ? "" : "Every expense category already has a budget"}
            className="btn-primary"
          >
            <Plus size={16} weight="bold" /> Set budget
          </button>
        </div>
      </header>

      <p className="text-sm font-medium text-muted">{monthLabel(month)}</p>

      {loading && (
        <div className="grid gap-3 lg:grid-cols-2" aria-busy="true">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card h-[132px] animate-pulse p-5" />
          ))}
        </div>
      )}

      {!loading && budgets.length === 0 && (
        <div className="card grid place-items-center p-14 text-center">
          <Target size={36} weight="duotone" className="text-accent/40" />
          <p className="mt-4 font-medium">No budgets for {monthLabel(month)} yet</p>
          <p className="mt-1 max-w-sm text-sm text-muted">
            Set a monthly limit for a category and this page will track how close you are riding to it.
          </p>
        </div>
      )}

      {!loading && (
        <div className="grid gap-3 lg:grid-cols-2">
          {budgets.map((b) => (
            <article key={b.id} className="card group p-5">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="grid h-10 w-10 place-items-center rounded-xl text-lg"
                    style={{ backgroundColor: `${b.category.color}1a` }}
                  >
                    {b.category.icon}
                  </span>
                  <div>
                    <p className="font-medium">{b.category.name}</p>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-faint">
                      {formatMoney(b.spent, cur)} of {formatMoney(b.limit_amount, cur)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <span className={`whitespace-nowrap rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums ${BADGE[b.status]}`}>
                    {b.percent_used}%
                  </span>
                  <button
                    onClick={() => remove(b)}
                    className="icon-btn opacity-0 transition hover:!bg-neg/10 hover:!text-neg group-hover:opacity-100 focus:opacity-100"
                    aria-label={`Remove budget for ${b.category.name}`}
                  >
                    <Trash size={15} />
                  </button>
                </div>
              </div>

              {/* Functional progress indicator (status, not decoration) */}
              <div
                role="progressbar"
                aria-valuenow={Math.min(b.percent_used, 999)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${b.category.name} budget usage`}
                className="h-2 overflow-hidden rounded-full bg-canvas ring-1 ring-inset ring-line"
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(b.percent_used, 100)}%`, backgroundColor: BAR[b.status] }}
                />
              </div>

              <p className={`mt-2.5 font-mono text-xs tabular-nums ${b.remaining >= 0 ? "text-faint" : "text-neg"}`}>
                {b.remaining >= 0
                  ? `${formatMoney(b.remaining, cur)} left this month`
                  : `${formatMoney(-b.remaining, cur)} over budget`}
              </p>
            </article>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={`Set budget for ${monthLabel(month)}`}>
        <form onSubmit={save} className="space-y-4">
          {error && (
            <p role="alert" className="rounded-[10px] border border-neg/25 bg-neg/10 px-4 py-2.5 text-sm text-neg">
              {error}
            </p>
          )}
          <div>
            <label className="label" htmlFor="budget-cat">Expense category</label>
            <select
              id="budget-cat"
              required
              className="input"
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            >
              <option value="">Choose a category</option>
              {unbudgeted.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="budget-limit">Monthly limit ({cur})</label>
            <input
              id="budget-limit"
              type="number"
              required
              min="1"
              step="0.01"
              inputMode="decimal"
              className="input font-mono tabular-nums"
              placeholder="5000"
              value={form.limit_amount}
              onChange={(e) => setForm({ ...form, limit_amount: e.target.value })}
            />
          </div>
          <button className="btn-primary w-full">Save budget</button>
        </form>
      </Modal>
    </div>
  );
}
