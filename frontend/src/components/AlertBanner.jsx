import { Warning } from "@phosphor-icons/react";

const TONE = {
  exceeded: "bg-neg/10 text-neg border-neg/20",
  warning: "bg-warn/10 text-warn border-warn/20",
};

/** Overspend banners. Only renders when a budget actually trips a threshold. */
export default function AlertBanner({ alerts = [] }) {
  if (!alerts.length) return null;
  return (
    <ul className="space-y-2">
      {alerts.map((a) => (
        <li
          key={a.category_name}
          className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${TONE[a.status]}`}
        >
          <Warning size={18} weight="fill" className="mt-0.5 shrink-0" />
          <p>
            {a.status === "exceeded" ? (
              <>
                <b>{a.category_name}</b> is over its monthly limit at{" "}
                {Math.round(a.percent_used)}% used.
              </>
            ) : (
              <>
                <b>{a.category_name}</b> has used {Math.round(a.percent_used)}% of its
                monthly limit.
              </>
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}
