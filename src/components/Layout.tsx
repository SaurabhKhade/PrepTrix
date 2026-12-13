import { NavLink, Outlet } from "react-router-dom";
import { classNames } from "../lib/utils";

const nav = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/tracker", label: "Tracker" },
  { to: "/analytics", label: "Analytics" },
  { to: "/errors", label: "Errors" },
  { to: "/prompts", label: "AI Interviewer" }, // ADDED
  { to: "/import-rules", label: "Import Rules" },
  { to: "/settings", label: "Settings" },
];

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5">
            <img 
              src="/favicon.svg" 
              alt="Preptrix Logo" 
              className="h-8 w-8 rounded-lg shadow-sm" 
            />
            <span className="text-lg font-semibold tracking-tight text-slate-100">Preptrix</span>
          </div>

          {/* Navigation */}
          <nav className="flex flex-wrap gap-1 text-sm">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end as any}
                className={({ isActive }) =>
                  classNames(
                    "rounded-lg px-3 py-1.5 transition-colors",
                    isActive ? "bg-sky-500/20 text-sky-300 font-medium" : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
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
      
      <footer className="border-t border-slate-800/50 py-4 text-center text-xs text-slate-500">
        Preptrix · Local-first · Data stays in your browser
      </footer>
    </div>
  );
}