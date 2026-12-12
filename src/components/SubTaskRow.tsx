import { useState } from "react";
import type { ProgressRecord, Status } from "../lib/types";
import { classNames, statusColor } from "../lib/utils";

const STATUSES: Status[] = ["Pending", "InProgress", "Done", "Deferred", "Skipped"];

type Props = {
  subtask: { subtaskId: string; subtaskOrder: number; subtaskTitle: string; subtaskMinutes: number };
  record: ProgressRecord;
  onChange: (patch: Partial<ProgressRecord>) => void;
};

export function SubTaskRow({ subtask, record, onChange }: Props) {
  const [expanded, setExpanded] = useState(false);
  const nextStatus = STATUSES[(STATUSES.indexOf(record.status) + 1) % STATUSES.length];

  return (
    <div className="py-3 group">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="font-mono text-xs text-slate-500 w-6 shrink-0 text-right">{subtask.subtaskOrder}.</span>
        
        <span className="flex-1 min-w-[200px] text-slate-200">{subtask.subtaskTitle}</span>
        
        <span className="rounded-md bg-slate-800/50 px-2 py-0.5 text-xs text-slate-400 border border-slate-700/50">
          {subtask.subtaskMinutes}m
        </span>

        {/* Status Button */}
        <button
          onClick={() => onChange({ status: nextStatus, updatedAt: new Date().toISOString() })}
          className={classNames("rounded-md px-2.5 py-1 text-xs font-medium transition-colors border shadow-sm", statusColor[record.status])}
          title="Click to cycle status"
        >
          {record.status}
        </button>

        {/* Time Input with custom unit label and hidden arrows */}
        <div className="relative flex items-center">
          <input
            type="number"
            step="0.25"
            min={0}
            className="w-20 rounded-md border border-slate-700 bg-slate-900/50 py-1 pl-2 pr-6 text-xs text-slate-200 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            placeholder="0.0"
            value={record.actualHours ?? ""}
            onChange={(e) =>
              onChange({
                actualHours: e.target.value ? parseFloat(e.target.value) : null,
                updatedAt: new Date().toISOString(),
              })
            }
          />
          <span className="absolute right-2 text-[10px] font-medium text-slate-500 pointer-events-none">hrs</span>
        </div>

        {/* Date Input with dark-mode calendar popup */}
        <input
          type="date"
          className="rounded-md border border-slate-700 bg-slate-900/50 px-2 py-1 text-xs text-slate-200 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 [color-scheme:dark]"
          value={record.completedDate ?? ""}
          onChange={(e) =>
            onChange({
              completedDate: e.target.value || null,
              updatedAt: new Date().toISOString(),
            })
          }
        />

        {/* Confidence Stars */}
        <div className="flex items-center gap-1 pl-1" aria-label="confidence">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              className={classNames(
                "h-3 w-3 rounded-full transition-all border",
                (record.confidence ?? 0) >= n 
                  ? "bg-sky-400 border-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.5)]" 
                  : "bg-slate-800 border-slate-600 hover:border-slate-400"
              )}
              onClick={() =>
                onChange({ confidence: n as any, updatedAt: new Date().toISOString() })
              }
              aria-label={`confidence ${n}`}
            />
          ))}
        </div>

        {/* Notes Toggle */}
        <button
          className={classNames(
            "text-xs px-2 py-1 rounded transition-colors",
            expanded ? "bg-slate-800 text-slate-200" : "text-slate-500 hover:text-slate-300 hover:bg-slate-800/50"
          )}
          onClick={() => setExpanded((v) => !v)}
        >
          Notes
        </button>
      </div>
      
      {/* Expanded Notes/Error Log */}
      {expanded && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 pl-10">
          <textarea
            className="rounded-lg border border-slate-700 bg-slate-900/50 p-2 text-xs text-slate-200 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 placeholder:text-slate-600"
            placeholder="Add task notes..."
            rows={2}
            value={record.notes}
            onChange={(e) => onChange({ notes: e.target.value, updatedAt: new Date().toISOString() })}
          />
          <textarea
            className="rounded-lg border border-slate-700 bg-slate-900/50 p-2 text-xs text-rose-200 focus:border-rose-500 focus:outline-none focus:ring-1 focus:ring-rose-500 placeholder:text-rose-900/50"
            placeholder="Log errors (pattern / proof / code / edge case...)"
            rows={2}
            value={record.errorLog}
            onChange={(e) => onChange({ errorLog: e.target.value, updatedAt: new Date().toISOString() })}
          />
        </div>
      )}
    </div>
  );
}