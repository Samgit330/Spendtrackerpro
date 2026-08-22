import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CaretLeft, CaretRight, MagnifyingGlass, PencilSimple, Plus, Trash, X,
} from "@phosphor-icons/react";
import client, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import Modal from "../components/Modal";
import { formatDate, formatMoney, todayISO } from "../utils/format";

const EMPTY_FORM = {
  type: "expense",
  amount: "",
  category_id: "",
  description: "",
  tx_date: "",
  payment_method: "upi",
};

function RowsSkeleton({ count = 6 }) {
  return (
    <tbody aria-busy="true">
      {[...Array(count)].map((_, i) => (
        <tr key={i} className="border-t border-line">
          <td colSpan={6} className="px-5 py-3">
            <div className="h-5 w-full animate-pulse rounded bg-line/60" />
          </td>
        </tr>
      ))}
    </tbody>
  );
}

export default function Transactions() {
  const { user } = useAuth();
  const cur = user?.currency ?? "INR";

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ q: "", type: "", category_id: "", month: "" });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const pageSize = 10;

  useEffect(() => {
    client.get("/categories").then((r) => setCategories(r.data)).catch(console.error);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, page_size: pageSize };
      Object.entries(filters).forEach(([k, v]) => v && (params[k] = v));
      const r = await client.get("/transactions", { params });
      setItems(r.data.items);
      setTotal(r.data.total);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  const [debouncedQ, setDebouncedQ] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(filters.q), 350);
    return () => clearTimeout(t);
  }, [filters.q]);
  useEffect(() => setPage(1), [debouncedQ, filters.type, filters.category_id, filters.month]);

  useEffect(() => {
    if (filters.q === debouncedQ) load();
  }, [load, debouncedQ]); // eslint-disable-line

  const categoryOptions = useMemo(
    () => categories.filter((c) => (form.type ? c.type === form.type : true)),
    [categories, form.type]
  );

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, tx_date: todayISO() });
    setError("");
    setShowModal(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      type: t.type,
      amount: t.amount,
      category_id: t.category?.id ?? "",
      description: t.description,
      tx_date: t.tx_date,
      payment_method: t.payment_method,
    });
    setError("");
    setShowModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");
    const payload = {
      type: form.type,
      amount: Number(form.amount),
      description: form.description,
      tx_date: form.tx_date || todayISO(),
      payment_method: form.payment_method,
      category_id: form.category_id ? Number(form.category_id) : null,
    };
    try {
      if (editing) await client.put(`/transactions/${editing.id}`, payload);
      else await client.post("/transactions", payload);
      setShowModal(false);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const remove = async (t) => {
    if (!window.confirm(`Delete "${t.description || "this transaction"}"?`)) return;
    await client.delete(`/transactions/${t.id}`);
    load();
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const activeFilters = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Transactions</h1>
          <p className="mt-1 text-sm text-muted">{total} record{total === 1 ? "" : "s"} logged</p>
        </div>
        <button onClick={openAdd} className="btn-primary">
          <Plus size={16} weight="bold" /> Add transaction
        </button>
      </header>

      {/* Filter bar */}
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <label className="relative min-w-[200px] flex-1">
          <span className="sr-only">Search</span>
          <MagnifyingGlass
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint"
          />
          <input
            className="input pl-9"
            placeholder="Search descriptions"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </label>
        <select
          aria-label="Type"
          className="input w-auto"
          value={filters.type}
          onChange={(e) => setFilters({ ...filters, type: e.target.value })}
        >
          <option value="">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select
          aria-label="Category"
          className="input w-auto"
          value={filters.category_id}
          onChange={(e) => setFilters({ ...filters, category_id: e.target.value })}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <input
          type="month"
          aria-label="Month"
          className="input w-auto"
          value={filters.month}
          onChange={(e) => setFilters({ ...filters, month: e.target.value })}
        />
        {activeFilters && (
          <button
            onClick={() => setFilters({ q: "", type: "", category_id: "", month: "" })}
            className="btn-ghost"
          >
            <X size={14} weight="bold" /> Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
              <th className="px-5 py-3 font-medium">Date</th>
              <th className="px-5 py-3 font-medium">Description</th>
              <th className="px-5 py-3 font-medium">Category</th>
              <th className="px-5 py-3 font-medium">Paid by</th>
              <th className="px-5 py-3 text-right font-medium">Amount</th>
              <th className="px-5 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>

          {loading ? (
            <RowsSkeleton />
          ) : items.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={6} className="px-5 py-14 text-center">
                  <p className="text-sm font-medium text-muted">No transactions match these filters.</p>
                  <button onClick={openAdd} className="btn-ghost mx-auto mt-4 !py-2 text-xs">
                    <Plus size={14} weight="bold" /> Add the first one
                  </button>
                </td>
              </tr>
            </tbody>
          ) : (
            <tbody>
              {items.map((t) => (
                <tr key={t.id} className="group border-t border-line transition hover:bg-canvas/70">
                  <td className="whitespace-nowrap px-5 py-3.5 text-muted">{formatDate(t.tx_date)}</td>
                  <td className="max-w-[220px] truncate px-5 py-3.5 font-medium">
                    {t.description || t.category?.name || "Transaction"}
                  </td>
                  <td className="px-5 py-3.5">
                    {t.category ? (
                      <span
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium"
                        style={{ backgroundColor: `${t.category.color}1a`, color: t.category.color }}
                      >
                        {t.category.name}
                      </span>
                    ) : (
                      <span className="text-xs italic text-faint">Uncategorized</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-xs uppercase tracking-wide text-faint">{t.payment_method}</td>
                  <td
                    className={`whitespace-nowrap px-5 py-3.5 text-right font-mono font-semibold tabular-nums ${
                      t.type === "income" ? "text-pos" : "text-neg"
                    }`}
                  >
                    {t.type === "income" ? "+" : "-"}{formatMoney(t.amount, cur)}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-0.5 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                      <button onClick={() => openEdit(t)} className="icon-btn" aria-label={`Edit ${t.description || "transaction"}`}>
                        <PencilSimple size={15} />
                      </button>
                      <button onClick={() => remove(t)} className="icon-btn hover:!bg-neg/10 hover:!text-neg" aria-label={`Delete ${t.description || "transaction"}`}>
                        <Trash size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          )}
        </table>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm">
          <p className="font-mono text-xs tabular-nums text-faint">
            Page {page} / {totalPages}
          </p>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-ghost !py-1.5">
              <CaretLeft size={13} weight="bold" /> Prev
            </button>
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="btn-ghost !py-1.5">
              Next <CaretRight size={13} weight="bold" />
            </button>
          </div>
        </div>
      </div>

      {/* Add / edit dialog */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? "Edit transaction" : "Add transaction"}>
        <form onSubmit={save} className="space-y-4">
          {error && (
            <p role="alert" className="rounded-[10px] border border-neg/25 bg-neg/10 px-4 py-2.5 text-sm text-neg">
              {error}
            </p>
          )}

          <fieldset>
            <legend className="label">Type</legend>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: "expense", on: "border-neg/30 bg-neg/10 text-neg", label: "Expense" },
                { id: "income", on: "border-pos/30 bg-pos/10 text-pos", label: "Income" },
              ].map((t) => (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => setForm({ ...form, type: t.id, category_id: "" })}
                  className={`rounded-[10px] border px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] ${
                    form.type === t.id ? t.on : "border-line text-muted hover:text-ink"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label className="label" htmlFor="amount">Amount ({cur})</label>
            <input
              id="amount"
              type="number"
              required
              min="0.01"
              step="0.01"
              inputMode="decimal"
              className="input font-mono tabular-nums"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </div>

          <div>
            <label className="label" htmlFor="category">Category</label>
            <select
              id="category"
              className="input"
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            >
              <option value="">
                {form.type === "expense" ? "Auto-detect from description" : "No category"}
              </option>
              {categoryOptions.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            {form.type === "expense" && !form.category_id && (
              <p className="mt-1.5 text-xs text-faint">
                Leave it on auto and we will pick a category from keywords like Swiggy, Uber or Amazon.
              </p>
            )}
          </div>

          <div>
            <label className="label" htmlFor="description">Description</label>
            <input
              id="description"
              maxLength={255}
              className="input"
              placeholder="Swiggy order, metro recharge..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="tx_date">Date</label>
              <input
                id="tx_date"
                type="date"
                required
                className="input"
                value={form.tx_date}
                onChange={(e) => setForm({ ...form, tx_date: e.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor="payment">Paid by</label>
              <select
                id="payment"
                className="input capitalize"
                value={form.payment_method}
                onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
              >
                {["upi", "cash", "card", "netbanking", "other"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          <button className="btn-primary w-full">{editing ? "Save changes" : "Add transaction"}</button>
        </form>
      </Modal>
    </div>
  );
}
