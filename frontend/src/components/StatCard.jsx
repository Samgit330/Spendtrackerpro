const KINDS = {
  pos: "bg-pos/10 text-pos",
  neg: "bg-neg/10 text-neg",
  accent: "bg-accent/10 text-accent",
  warn: "bg-warn/10 text-warn",
};

/** Metric tile. Numbers use the mono face with tabular figures. */
export default function StatCard({ title, value, icon: Icon, kind = "accent", sub }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${KINDS[kind]}`}>
        <Icon size={20} weight="duotone" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wider text-muted">{title}</p>
        <p className="truncate font-mono text-xl font-semibold tabular-nums">{value}</p>
        {sub && <p className="truncate text-xs text-faint">{sub}</p>}
      </div>
    </div>
  );
}
