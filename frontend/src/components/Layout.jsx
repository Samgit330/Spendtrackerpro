import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowsLeftRight, ChartBar, Gear, List, MoonStars, SignOut,
  SquaresFour, Sun, Tag, Target, X,
} from "@phosphor-icons/react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../hooks/useTheme";
import { initials } from "../utils/format";

const NAV = [
  { to: "/", label: "Dashboard", icon: SquaresFour },
  { to: "/transactions", label: "Transactions", icon: ArrowsLeftRight },
  { to: "/categories", label: "Categories", icon: Tag },
  { to: "/budgets", label: "Budgets", icon: Target },
  { to: "/reports", label: "Reports", icon: ChartBar },
  { to: "/profile", label: "Profile Settings", icon: Gear },
];

const TITLES = Object.fromEntries(NAV.map((n) => [n.to, n.label]));

export default function Layout() {
  const { user, logout } = useAuth();
  const [theme, toggleTheme] = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const sidebar = (
    <div className="flex h-full w-64 flex-col bg-stone-950 text-stone-300">
      <div className="px-6 pb-2 pt-7">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-base font-bold text-stone-950">
            L
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-white">Ledgerline</span>
        </div>
      </div>

      <nav className="mt-4 flex-1 space-y-0.5 px-3">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `mb-0.5 flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition ${
                isActive
                  ? "bg-stone-800/80 font-semibold text-white"
                  : "text-stone-400 hover:bg-stone-900 hover:text-white"
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-stone-800/80 p-4">
        <div className="mb-3 flex items-center gap-3 px-1">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-500/15 text-xs font-bold uppercase text-emerald-400">
            {initials(user?.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">{user?.name}</p>
            <p className="truncate text-xs text-stone-500">{user?.email}</p>
          </div>
        </div>
        <div className="flex gap-1">
          <button
            onClick={toggleTheme}
            className="icon-btn !text-stone-400 hover:!bg-stone-900 hover:!text-white"
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? <Sun size={16} /> : <MoonStars size={16} />}
          </button>
          <button
            onClick={() => { logout(); navigate("/login"); }}
            className="icon-btn !text-stone-400 hover:!bg-stone-900 hover:!text-rose-300"
            aria-label="Sign out"
          >
            <SignOut size={16} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-canvas/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(!open)} className="icon-btn" aria-label="Toggle navigation">
            {open ? <X size={18} /> : <List size={18} />}
          </button>
          <span className="text-sm font-semibold tracking-tight">
            {TITLES[location.pathname] ?? "Ledgerline"}
          </span>
          <button onClick={toggleTheme} className="icon-btn" aria-label="Toggle theme">
            {theme === "dark" ? <Sun size={16} /> : <MoonStars size={16} />}
          </button>
        </header>

        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
