import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { getPlanDays } from "../lib/plan";
import { useEffect, useState } from "react";
import type { PlanDay } from "../lib/types";
import { Heatmap } from "../components/Heatmap";
import { today } from "../lib/utils";

export default function Dashboard() {
  const [days, setDays] = useState<PlanDay[]>([]);
  const records = useLiveQuery(() => db.progress.toArray(), [], []);

  useEffect(() => {
    getPlanDays().then(setDays);
  }, []);

  const recordsByTask = useMemo(
    () => new Map((records ?? []).map((r) => [r.taskId, r])),
    [records]
  );

  const stats = useMemo(() => {
    if (!days.length || !records) return null;
    let totalTasks = 0;
    let doneTasks = 0;
    let totalPlannedHours = 0;
    let totalActualHours = 0;
    const byCategory: Record<string, { total: number; done: number }> = {};
    const byPhase: Record<string, { total: number; done: number }> = {};
    const recent: Array<{ taskId: string; title: string; date: string; day: number }> = [];
    const todayISO = today();
    let onTime = 0;
    let late = 0;

    for (const d of days) {
      totalPlannedHours += d.plannedHours;
      if (!byCategory[d.category]) byCategory[d.category] = { total: 0, done: 0 };
      if (!byPhase[d.phase]) byPhase[d.phase] = { total: 0, done: 0 };
      for (const s of d.subtasks) {
        totalTasks++;
        byCategory[d.category].total++;
        byPhase[d.phase].total++;
        const r = recordsByTask.get(s.subtaskId);
        if (r) {
          if (r.status === "Done") {
            doneTasks++;
            byCategory[d.category].done++;
            byPhase[d.phase].done++;
            if (r.completedDate) {
              if (r.completedDate <= d.date) onTime++;
              else late++;
              recent.push({ taskId: s.subtaskId, title: s.subtaskTitle, date: r.completedDate, day: d.dayNumber });
            }
          }
          totalActualHours += r.actualHours ?? 0;
        }
      }
    }

    recent.sort((a, b) => b.date.localeCompare(a.date));

    return {
      totalTasks, doneTasks, totalPlannedHours, totalActualHours,
      byCategory, byPhase, recent: recent.slice(0, 8),
      onTime, late, todayISO,
    };
  }, [days, records, recordsByTask]);

  if (!stats) return <div className="text-slate-400">Loading…</div>;

  const adherence = stats.doneTasks > 0 ? Math.round((stats.onTime / stats.doneTasks) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-slate-400">Progress at a glance · plan runs Jan 1 – May 1, 2027</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <KPI label="Tasks done" value={`${stats.doneTasks} / ${stats.totalTasks}`} />
        <KPI label="Hours actual" value={`${stats.totalActualHours.toFixed(1)}h`} sub={`${stats.totalPlannedHours}h planned`} />
        <KPI label="Adherence" value={`${adherence}%`} sub={`${stats.onTime} on-time · ${stats.late} late`} />
        <KPI
          label="Completion"
          value={`${Math.round((stats.doneTasks / stats.totalTasks) * 100)}%`}
        />
        <KPI
          label="Next up"
          value={
            (() => {
              for (const d of days) {
                for (const s of d.subtasks) {
                  const r = recordsByTask.get(s.subtaskId);
                  if (!r || r.status === "Pending") return `Day ${d.dayNumber}`;
                }
              }
              return "All done 🎉";
            })()
          }
        />
      </div>

      <Section title="Plan heatmap">
        <Heatmap days={days} recordsByTask={recordsByTask} />
        <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
          <Legend color="bg-emerald-500" label="Done" />
          <Legend color="bg-amber-400" label="In progress" />
          <Legend color="bg-orange-500" label="Deferred" />
          <Legend color="bg-rose-500" label="Skipped" />
          <Legend color="bg-slate-700" label="Pending" />
        </div>
      </Section>

      <div className="grid gap-6 md:grid-cols-2">
        <Section title="Category progress">
          {Object.entries(stats.byCategory).map(([cat, v]) => (
            <Bar key={cat} label={cat} value={v.done} total={v.total} />
          ))}
        </Section>
        <Section title="Phase progress">
          {Object.entries(stats.byPhase).map(([ph, v]) => (
            <Bar key={ph} label={ph} value={v.done} total={v.total} />
          ))}
        </Section>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Section title="Recent activity">
          {stats.recent.length === 0 ? (
            <p className="text-sm text-slate-500">Nothing completed yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {stats.recent.map((r) => (
                <li key={r.taskId} className="flex items-start gap-2">
                  <span className="text-xs text-slate-500">D{r.day}</span>
                  <span className="flex-1">{r.title}</span>
                  <span className="text-xs text-slate-500">{r.date}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Upcoming">
          {(() => {
            const list: Array<{ day: number; title: string }> = [];
            for (const d of days) {
              for (const s of d.subtasks) {
                const r = recordsByTask.get(s.subtaskId);
                if (!r || r.status === "Pending") {
                  list.push({ day: d.dayNumber, title: s.subtaskTitle });
                  if (list.length >= 8) break;
                }
              }
              if (list.length >= 8) break;
            }
            if (!list.length) return <p className="text-sm text-slate-500">All subtasks handled.</p>;
            return (
              <ul className="space-y-2 text-sm">
                {list.map((u, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-xs text-slate-500">D{u.day}</span>
                    <span className="flex-1">{u.title}</span>
                  </li>
                ))}
              </ul>
            );
          })()}
        </Section>
      </div>

      <div className="flex flex-wrap gap-3 text-sm">
        <Link to="/tracker" className="rounded-lg bg-sky-600 px-4 py-2 hover:bg-sky-500">Open tracker</Link>
        <a href="/plan/sde2-4month-2027.csv" download className="rounded-lg border border-slate-700 px-4 py-2 hover:bg-slate-800">
          Download plan CSV
        </a>
      </div>
    </div>
  );
}

function KPI({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
      <h3 className="mb-3 text-sm font-semibold text-slate-200">{title}</h3>
      {children}
    </div>
  );
}

function Bar({ label, value, total }: { label: string; value: number; total: number }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="mb-2">
      <div className="mb-1 flex justify-between text-xs text-slate-400">
        <span>{label}</span>
        <span>{value}/{total} · {pct}%</span>
      </div>
      <div className="h-2 rounded bg-slate-800">
        <div className="h-2 rounded bg-sky-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className={`inline-block h-3 w-3 rounded-sm ${color}`} />
      {label}
    </span>
  );
}