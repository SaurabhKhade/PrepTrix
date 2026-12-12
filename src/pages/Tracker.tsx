import { useEffect, useMemo, useState, useRef } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../lib/db";
import { getPlanDays } from "../lib/plan";
import type { PlanDay, ProgressRecord } from "../lib/types";
import { DayCard } from "../components/DayCard";
import { classNames, getDayStatus } from "../lib/utils";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May"];

export default function Tracker() {
  const [days, setDays] = useState<PlanDay[]>([]);
  const records = useLiveQuery(() => db.progress.toArray(), [], []);
  const [phase, setPhase] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState("");

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const firstPendingRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    getPlanDays().then(setDays);
  }, []);

  const recordsByTask = useMemo(
    () => new Map((records ?? []).map((r) => [r.taskId, r])),
    [records]
  );

  // Find the first day that is not fully completed
  const firstPendingDayNumber = useMemo(() => {
    if (!days.length) return null;
    for (const d of days) {
      const status = getDayStatus(d, recordsByTask);
      if (status === "Pending" || status === "InProgress") return d.dayNumber;
    }
    return days[0]?.dayNumber; // fallback
  }, [days, recordsByTask]);

  // Auto-scroll the horizontal timeline to the first pending day on load
  useEffect(() => {
    if (firstPendingRef.current && scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const element = firstPendingRef.current;
      // Center the element in the container
      const offset = element.offsetLeft - container.clientWidth / 2 + element.clientWidth / 2;
      container.scrollTo({ left: offset, behavior: "smooth" });
    }
  }, [firstPendingDayNumber]); // Trigger when days load or pending changes

  const filtered = useMemo(() => {
    return days.filter((d) => {
      if (phase && d.phase !== phase) return false;
      if (category && d.category !== category) return false;
      if (month && !d.date.startsWith(month)) return false;
      if (search) {
        const q = search.toLowerCase();
        const matchDay = d.topic.toLowerCase().includes(q) || d.taskDetails.toLowerCase().includes(q);
        const matchSub = d.subtasks.some((s) => s.subtaskTitle.toLowerCase().includes(q));
        if (!matchDay && !matchSub) return false;
      }
      if (status) {
        const recs = d.subtasks.map((s) => recordsByTask.get(s.subtaskId));
        const has = recs.some((r) => r?.status === status);
        if (!has) return false;
      }
      return true;
    });
  }, [days, phase, category, status, search, month, recordsByTask]);

  const grouped = useMemo(() => {
    const g: Record<string, PlanDay[]> = {};
    for (const d of filtered) {
      const key = d.date.slice(0, 7);
      if (!g[key]) g[key] = [];
      g[key].push(d);
    }
    return g;
  }, [filtered]);

  const updateTask = async (taskId: string, patch: Partial<ProgressRecord>) => {
    await db.progress.update(taskId, patch as any);
  };

  const bulkAction = async (day: PlanDay, action: "done" | "pending" | "defer" | "skip") => {
    const ids = day.subtasks.map((s) => s.subtaskId);
    const now = new Date().toISOString();
    await db.transaction("rw", db.progress, async () => {
      for (const id of ids) {
        if (action === "done") {
          await db.progress.update(id, { status: "Done", completedDate: day.date, dayStatusOverride: "", updatedAt: now });
        }
        if (action === "pending") {
          await db.progress.update(id, { status: "Pending", completedDate: null, dayStatusOverride: "", updatedAt: now });
        }
        if (action === "defer") {
          await db.progress.update(id, { status: "Deferred", dayStatusOverride: "Deferred", updatedAt: now });
        }
        if (action === "skip") {
          await db.progress.update(id, { status: "Skipped", dayStatusOverride: "Skipped", updatedAt: now });
        }
      }
    });
  };

  const setDayNotes = async (day: PlanDay, notes: string) => {
    const ids = day.subtasks.map((s) => s.subtaskId);
    await db.transaction("rw", db.progress, async () => {
      for (const id of ids) await db.progress.update(id, { dayNotes: notes });
    });
  };

  const jumpToNextPending = () => {
    for (const d of days) {
      const has = d.subtasks.some((s) => (recordsByTask.get(s.subtaskId)?.status ?? "Pending") === "Pending");
      if (has) {
        const el = document.getElementById(`day-${d.dayNumber}`);
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
  };

  const uniquePhases = Array.from(new Set(days.map((d) => d.phase))).filter(Boolean);
  const uniqueCats = Array.from(new Set(days.map((d) => d.category))).filter(Boolean);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Tracker</h1>
        <p className="text-sm text-slate-400">Edit any day, any time. Completed date is your actual attended date.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select value={phase} onChange={(e) => setPhase(e.target.value)} className="rounded border border-slate-700 bg-slate-900 px-2 py-1">
          <option value="">All phases</option>
          {uniquePhases.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded border border-slate-700 bg-slate-900 px-2 py-1">
          <option value="">All categories</option>
          {uniqueCats.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded border border-slate-700 bg-slate-900 px-2 py-1">
          <option value="">Any status</option>
          <option value="Pending">Pending</option>
          <option value="InProgress">InProgress</option>
          <option value="Done">Done</option>
          <option value="Deferred">Deferred</option>
          <option value="Skipped">Skipped</option>
        </select>
        <select value={month} onChange={(e) => setMonth(e.target.value)} className="rounded border border-slate-700 bg-slate-900 px-2 py-1">
          <option value="">All months</option>
          {MONTHS.map((m, i) => {
            const key = `2027-${String(i + 1).padStart(2, "0")}`;
            return <option key={m} value={key}>{m} 2027</option>;
          })}
        </select>
        <input
          type="search"
          placeholder="Search topic or subtask…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-64 rounded border border-slate-700 bg-slate-900 px-2 py-1"
        />
        <button onClick={jumpToNextPending} className="rounded bg-sky-700 px-3 py-1 text-sm hover:bg-sky-600">Jump to next pending</button>
      </div>

      {/* Clean, centered horizontal Day Selector */}
      <div className="sticky top-[57px] z-20 border-b border-slate-800 bg-slate-950/95 py-3 backdrop-blur">
        <div 
          ref={scrollContainerRef} 
          className="no-scrollbar flex gap-2 overflow-x-auto px-4 sm:px-6 lg:px-8"
        >
          {days.map((d) => {
            const s = getDayStatus(d, recordsByTask);
            let color = "bg-slate-900 text-slate-400 border-slate-700 hover:border-slate-500 hover:text-slate-200";
            if (s === "Done") color = "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
            else if (s === "InProgress") color = "bg-amber-500/10 text-amber-400 border-amber-500/30";
            else if (s === "Skipped") color = "bg-rose-500/10 text-rose-400 border-rose-500/30";
            else if (s === "Deferred") color = "bg-orange-500/10 text-orange-400 border-orange-500/30";

            const isFirstPending = d.dayNumber === firstPendingDayNumber;

            return (
              <button
                key={d.dayNumber}
                ref={isFirstPending ? firstPendingRef : null}
                onClick={() => document.getElementById(`day-${d.dayNumber}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                className={classNames(
                  "shrink-0 flex items-center justify-center rounded-lg border w-10 h-10 text-sm font-semibold transition",
                  color,
                  isFirstPending && "border-sky-500 text-sky-400 bg-sky-500/10"
                )}
                title={`Day ${d.dayNumber} - ${s}`}
              >
                {d.dayNumber}
              </button>
            );
          })}
        </div>
      </div>

      {Object.entries(grouped).map(([monthKey, dayList]) => (
        <section key={monthKey} className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">{monthKey}</h2>
          {dayList.map((day) => {
            const recs = day.subtasks.map((s) => recordsByTask.get(s.subtaskId)!).filter(Boolean);
            if (recs.length === 0) return null;
            return (
              <div key={day.dayNumber} id={`day-${day.dayNumber}`} className="scroll-mt-36">
                <DayCard
                  day={day}
                  records={recs}
                  onUpdate={updateTask}
                  onBulk={(a) => bulkAction(day, a)}
                  onDayNotes={(n) => setDayNotes(day, n)}
                />
              </div>
            );
          })}
        </section>
      ))}

      {filtered.length === 0 && <p className="text-sm text-slate-500">No days match the current filters.</p>}
    </div>
  );
}