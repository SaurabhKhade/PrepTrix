import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { ensurePlanLoaded } from "./lib/plan";
import { Layout } from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Tracker from "./pages/Tracker";
import Analytics from "./pages/Analytics";
import Errors from "./pages/Errors";
import Settings from "./pages/Settings";
import ImportRules from "./pages/ImportRules";
import InterviewPrompts from "./pages/InterviewPrompts";

export default function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ensurePlanLoaded()
      .then(() => setReady(true))
      .catch((e) => setError(String(e?.message ?? e)));
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-lg rounded-xl border border-rose-800 bg-rose-950/30 p-6">
          <h1 className="text-xl font-semibold text-rose-300 mb-2">Failed to load plan</h1>
          <p className="text-sm text-slate-300 mb-4">{error}</p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => location.reload()}
              className="rounded-lg bg-slate-700 px-4 py-2 text-sm hover:bg-slate-600"
            >
              Retry
            </button>
            <a
              href="/plan/sde2-4month-2027.csv"
              download
              className="rounded-lg bg-sky-700 px-4 py-2 text-sm hover:bg-sky-600"
            >
              Download plan CSV
            </a>
            <Link to="/import-rules" className="rounded-lg bg-slate-700 px-4 py-2 text-sm hover:bg-slate-600">
              Import rules
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-400">Loading plan…</div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="tracker" element={<Tracker />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="errors" element={<Errors />} />
          <Route path="prompts" element={<InterviewPrompts />} />
          <Route path="settings" element={<Settings />} />
          <Route path="import-rules" element={<ImportRules />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}