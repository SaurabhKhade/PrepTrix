import { useState } from "react";
import type { PlanDay, ProgressRecord } from "../lib/types";
import { classNames, formatDate, getCategoryColor, statusColor } from "../lib/utils";
import { SubTaskRow } from "./SubTaskRow";

type Props = {
  day: PlanDay;
  records: ProgressRecord[];
  onUpdate: (taskId: string, patch: Partial<ProgressRecord>) => void;
  onBulk: (action: "done" | "pending" | "defer" | "skip") => void;
  onDayNotes: (notes: string) => void;
};

export function DayCard({ day, records, onUpdate, onBulk, onDayNotes }: Props) {
  const [expanded, setExpanded] = useState(false);
  
  const doneCount = records.filter((r) => r.status === "Done").length;
  const total = records.length;
  
  const rollup = records[0]?.dayStatusOverride
    ? records[0].dayStatusOverride
    : total > 0 && doneCount === total
    ? "Done"
    : doneCount > 0
    ? `Partial ${doneCount}/${total}`
    : "Pending";
    
  const actualSum = records.reduce((a, r) => a + (r.actualHours ?? 0), 0);
  const dayNotes = records[0]?.dayNotes ?? "";
  
  // Determine badge color based on rollup string
  let statusBadgeClass = statusColor.Pending;
  if (rollup === "Done") statusBadgeClass = statusColor.Done;
  else if (rollup === "Deferred") statusBadgeClass = statusColor.Deferred;
  else if (rollup === "Skipped") statusBadgeClass = statusColor.Skipped;
  else if (rollup.startsWith("Partial")) statusBadgeClass = statusColor.InProgress;

  const catColor = getCategoryColor(day.category);

  return (
    <div className={classNames(
      "rounded-xl border border-slate-800 bg-slate-900 transition-all duration-200",
      expanded ? "shadow-lg ring-1 ring-slate-700/50" : "hover:border-slate-700"
    )}>
      {/* Compact Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center gap-3 p-3 text-left focus:outline-none"
      >
        {/* Day Badge */}
        <div className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg bg-slate-800/50 text-slate-400 border border-slate-700/50">
          <span className="text-[8px] uppercase tracking-wider font-semibold">Day</span>
          <span className="text-sm font-bold text-slate-200 leading-none mt-0.5">{day.dayNumber}</span>
        </div>

        {/* Main Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="font-semibold text-slate-100 text-sm">{formatDate(day.date)}</span>
            <span className={classNames("rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wide uppercase border", catColor)}>
              {day.category}
            </span>
            <span className="text-[10px] text-slate-500 uppercase font-medium">{day.dayType}</span>
          </div>
          <p className="truncate text-xs text-slate-400">{day.topic}</p>
        </div>

        {/* Right Side: Time + Status + Chevron (Single Line) */}
        <div className="flex shrink-0 items-center gap-3 pr-1">
          <div className="text-xs font-medium tabular-nums">
            <span className={actualSum > 0 ? "text-sky-400" : "text-slate-400"}>{actualSum.toFixed(1)}h</span>
            <span className="text-slate-600"> / {day.plannedHours}h</span>
          </div>
          
          <span className={classNames("inline-flex items-center justify-center min-w-[64px] rounded-full border px-2 py-0.5 text-[11px] font-semibold", statusBadgeClass)}>
            {rollup}
          </span>

          <svg
            className={classNames("h-4 w-4 text-slate-500 transition-transform duration-200", expanded ? "rotate-180" : "")}
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {/* Expanded Body */}
      {expanded && (
        <div className="border-t border-slate-800 bg-slate-950/30 px-3 py-3 rounded-b-xl">
          <p className="mb-3 text-xs text-slate-400 leading-relaxed max-w-4xl">{day.taskDetails}</p>
          
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs border-b border-slate-800/50 pb-3">
            <span className="text-slate-500 mr-1">Bulk:</span>
            <button onClick={() => onBulk("done")} className="rounded border border-emerald-900/50 bg-emerald-900/20 px-2 py-1 text-emerald-300 hover:bg-emerald-900/40 transition">All Done</button>
            <button onClick={() => onBulk("pending")} className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-slate-300 hover:bg-slate-700 transition">Reset</button>
            <button onClick={() => onBulk("defer")} className="rounded border border-orange-900/50 bg-orange-900/20 px-2 py-1 text-orange-300 hover:bg-orange-900/40 transition">Defer</button>
            <button onClick={() => onBulk("skip")} className="rounded border border-rose-900/50 bg-rose-900/20 px-2 py-1 text-rose-300 hover:bg-rose-900/40 transition">Skip</button>
          </div>

          <ul className="divide-y divide-slate-800/50">
            {day.subtasks.map((sub, i) => (
              <li key={sub.subtaskId}>
                <SubTaskRow
                  subtask={sub}
                  record={records[i] ?? records[0]}
                  onChange={(patch) => onUpdate(sub.subtaskId, patch)}
                />
              </li>
            ))}
          </ul>
          
          <details className="mt-3 pt-3 border-t border-slate-800/50">
            <summary className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-300">Day Notes</summary>
            <textarea
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-2 text-xs focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              rows={2}
              placeholder="Add specific notes for the whole day here..."
              value={dayNotes}
              onChange={(e) => onDayNotes(e.target.value)}
            />
          </details>
        </div>
      )}
    </div>
  );
}