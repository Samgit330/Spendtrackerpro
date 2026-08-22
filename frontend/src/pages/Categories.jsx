import { useEffect, useState } from "react";
import { PencilSimple, Plus, Trash } from "@phosphor-icons/react";
import client, { getErrorMessage } from "../api/client";
import Modal from "../components/Modal";

/* Category avatars are user-picked emoji glyphs (stored as data). */
const ICONS = ["🍔", "🛒", "🚗", "🏠", "💡", "🎬", "❤️", "📚", "🛍️", "✈️", "💰", "💼", "📈", "🎁", "🧾"];
const COLORS = [
  "#ef4444", "#f97316", "#eab308", "#84cc16", "#22c55e", "#14b8a6",
  "#06b6d4", "#3b82f6", "#6366f1", "#8b5cf6", "#d946ef", "#ec4899",
];

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", type: "expense", color: COLORS[0], icon: ICONS[0] });
  const [error, setError] = useState("");

  const load = () => client.get("/categories").then((r) => setCategories(r.data)).catch(console.error);
  useEffect(() => { load(); }, []);

  const openAdd = (type) => {
    setEditing(null);
    setForm({ name: "", type, color: COLORS[0], icon: ICONS[0] });
    setError("");
    setShowModal(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({ name: c.name, type: c.type, color: c.color, icon: c.icon });
    setError("");
    setShowModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editing) await client.put(`/categories/${editing.id}`, { name: form.name, color: form.color, icon: form.icon });
      else await client.post("/categories", form);
      setShowModal(false);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete "${c.name}"?`)) return;
    try {
      await client.delete(`/categories/${c.id}`);
      load();
    } catch (err) {
      window.alert(getErrorMessage(err));
    }
  };

  const section = (type, title) => (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-tight text-muted">{title}</h2>
        <button onClick={() => openAdd(type)} className="btn-ghost !py-1.5 text-xs">
          <Plus size={13} weight="bold" /> Add
        </button>
      </div>
      {categories.filter((c) => c.type === type).length === 0 ? (
        <p className="card p-6 text-center text-sm text-muted">No {type} categories yet.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {categories.filter((c) => c.type === type).map((c) => (
            <div key={c.id} className="card group flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <span
                  className="grid h-10 w-10 place-items-center rounded-xl text-lg"
                  style={{ backgroundColor: `${c.color}1a` }}
                >
                  {c.icon}
                </span>
                <div>
                  <p className="font-medium">{c.name}</p>
                  <span className="mt-1 block h-1 w-9 rounded-full" style={{ backgroundColor: c.color }} />
                </div>
              </div>
              <div className="flex gap-0.5 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                <button onClick={() => openEdit(c)} className="icon-btn" aria-label={`Edit ${c.name}`}>
                  <PencilSimple size={15} />
                </button>
                <button onClick={() => remove(c)} className="icon-btn hover:!bg-neg/10 hover:!text-neg" aria-label={`Delete ${c.name}`}>
                  <Trash size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
        <p className="mt-1 text-sm text-muted">
          Color-coded buckets that keep reports and budgets meaningful.
        </p>
      </header>

      {section("expense", "Expenses")}
      {section("income", "Income")}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? `Edit ${editing.name}` : `New ${form.type} category`}>
        <form onSubmit={save} className="space-y-4">
          {error && (
            <p role="alert" className="rounded-[10px] border border-neg/25 bg-neg/10 px-4 py-2.5 text-sm text-neg">
              {error}
            </p>
          )}

          <div>
            <label className="label" htmlFor="cat-name">Name</label>
            <input
              id="cat-name"
              required
              maxLength={50}
              className="input"
              placeholder="Coffee runs"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          {!editing && (
            <fieldset>
              <legend className="label">Type</legend>
              <div className="grid grid-cols-2 gap-2">
                {["expense", "income"].map((t) => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => setForm({ ...form, type: t })}
                    className={`rounded-[10px] border px-4 py-2.5 text-sm font-semibold capitalize transition active:scale-[0.98] ${
                      form.type === t ? "border-accent/40 bg-accent/10 text-accent" : "border-line text-muted"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset>
            <legend className="label">Icon</legend>
            <div className="flex flex-wrap gap-1.5">
              {ICONS.map((i) => (
                <button
                  type="button"
                  key={i}
                  onClick={() => setForm({ ...form, icon: i })}
                  aria-label={`Icon ${i}`}
                  aria-pressed={form.icon === i}
                  className={`grid h-9 w-9 place-items-center rounded-[10px] border text-lg transition active:scale-[0.94] ${
                    form.icon === i ? "border-accent/50 bg-accent/10" : "border-line hover:bg-canvas"
                  }`}
                >
                  {i}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="label">Color</legend>
            <div className="flex flex-wrap gap-1.5">
              {COLORS.map((col) => (
                <button
                  type="button"
                  key={col}
                  onClick={() => setForm({ ...form, color: col })}
                  aria-label={`Color ${col}`}
                  aria-pressed={form.color === col}
                  className={`h-7 w-7 rounded-full transition active:scale-[0.94] ${
                    form.color === col ? "ring-2 ring-ink/60 ring-offset-2 ring-offset-surface" : ""
                  }`}
                  style={{ backgroundColor: col }}
                />
              ))}
            </div>
          </fieldset>

          <button className="btn-primary w-full">{editing ? "Save changes" : "Create category"}</button>
        </form>
      </Modal>
    </div>
  );
}
