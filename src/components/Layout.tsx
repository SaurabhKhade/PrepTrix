import { NavLink, Outlet } from "react-router-dom";
import { classNames } from "../lib/utils";

const nav = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/tracker", label: "Tracker" },
  { to: "/analytics", label: "Analytics" },
  { to: "/errors", label: "Errors" },
  { to: "/import-rules", label: "Import Rules" },
  { to: "/settings", label: "Settings" },
];

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-sky-500 flex items-center justify-center text-slate-950 font-bold">P</div>
            <span className="text-lg font-semibold tracking-tight">Preptrix</span>
          </div>
          <nav className="flex flex-wrap gap-1 text-sm">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end as any}
                className={({ isActive }) =>
                  classNames(
                    "rounded-lg px-3 py-1.5 transition",
                    isActive ? "bg-sky-500/20 text-sky-300" : "text-slate-300 hover:bg-slate-800"
                  )
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        Preptrix · local-first · data stays in your browser
      </footer>
    </div>
  );
}