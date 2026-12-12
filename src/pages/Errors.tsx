import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../lib/db";
import { getPlanDays } from "../lib/plan";
import type { PlanDay } from "../lib/types";

export default function Errors() {
  const [days, setDays] = useState<PlanDay[]>([]);
  const [category, setCategory] = useState("");
  const records = useLiveQuery(() => db.progress.toArray(), [], []);

  useEffect(() => { getPlanDays().then(setDays); }, []);

  const entries = useMemo(() => {
    if (!records) return [];
    const byTask = new Map(records.map((r) => [r.taskId, r]));
    const list: Array<{ day: PlanDay; title: string; errorLog: string; notes: string; date: string | null }> = [];
    for (const d of days) {
      if (category && d.category !== category) continue;
      for (const s of d.subtasks) {
        const r = byTask.get(s.subtaskId);
        if (r?.errorLog) {
          list.push({ day: d, title: s.subtaskTitle, errorLog: r.errorLog, notes: r.notes, date: r.completedDate });
        }
      }
    }
    return list.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  }, [days, records, category]);

  const categories = Array.from(new Set(days.map((d) => d.category))).filter(Boolean);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Error Log</h1>
          <p className="text-sm text-slate-400">All error-log entries, grouped by day.</p>
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-sm">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {entries.length === 0 ? (
        <p className="text-sm text-slate-500">No error-log entries yet.</p>
      ) : (
        <ul className="space-y-3">
          {entries.map((e, i) => (
            <li key={i} className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
              <div className="mb-1 flex flex-wrap gap-2 text-xs text-slate-500">
                <span>Day {e.day.dayNumber}</span>
                <span>·</span>
                <span>{e.day.date}</span>
                <span>·</span>
                <span className="rounded-full bg-sky-500/20 px-2 text-sky-300">{e.day.category}</span>
                {e.date && <span className="ml-auto">completed {e.date}</span>}
              </div>
              <p className="text-sm font-medium">{e.title}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-rose-300">{e.errorLog}</p>
              {e.notes && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-400">Notes: {e.notes}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}