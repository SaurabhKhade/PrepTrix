import { useState } from "react";
import type { ProgressRecord, Status } from "../lib/types";
import { classNames, statusColor } from "../lib/utils";
import { useSettings } from "../lib/settings";

const STATUSES: Status[] = ["Pending", "InProgress", "Done", "Deferred", "Skipped"];

type Props = {
  subtask: { subtaskId: string; subtaskOrder: number; subtaskTitle: string; subtaskMinutes: number };
  record: ProgressRecord;
  onChange: (patch: Partial<ProgressRecord>) => void;
};

export function SubTaskRow({ subtask, record, onChange }: Props) {
  const [expanded, setExpanded] = useState(false);
  const { settings } = useSettings();
  const nextStatus = STATUSES[(STATUSES.indexOf(record.status) + 1) % STATUSES.length];

  const handleMetricChange = (metric: string, value: string) => {
    const num = value ? parseInt(value, 10) : undefined;
    const updated = { ...(record.extraMetrics || {}) };
    if (num) updated[metric] = num;
    else delete updated[metric];
    onChange({ extraMetrics: updated, updatedAt: new Date().toISOString() });
  };

  const hasMetrics = settings.enabledMetrics.length > 0;

  return (
    <div className="py-3">
      {/* ROW 1: Main Task Info */}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="font-mono text-xs text-slate-500 w-6 shrink-0 text-right">{subtask.subtaskOrder}.</span>
        <span className="flex-1 min-w-[200px] text-slate-200 font-medium">{subtask.subtaskTitle}</span>
        
        {/* Time Input */}
        <div className="relative flex items-center">
          <input
            type="number" step="0.25" min={0} placeholder="0.0"
            className="w-16 rounded-md border border-slate-700 bg-slate-900/50 py-1 pl-2 pr-6 text-xs text-slate-200 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            value={record.actualHours ?? ""}
            onChange={(e) => onChange({ actualHours: e.target.value ? parseFloat(e.target.value) : null, updatedAt: new Date().toISOString() })}
          />
          <span className="absolute right-2 text-[10px] font-medium text-slate-500 pointer-events-none">hrs</span>
        </div>

        {/* Date Input */}
        <input
          type="date"
          className="rounded-md border border-slate-700 bg-slate-900/50 px-2 py-1 text-xs text-slate-200 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 [color-scheme:dark]"
          value={record.completedDate ?? ""}
          onChange={(e) => onChange({ completedDate: e.target.value || null, updatedAt: new Date().toISOString() })}
        />

        {/* Status Button */}
        <button
          onClick={() => onChange({ status: nextStatus, updatedAt: new Date().toISOString() })}
          className={classNames("rounded-md px-2.5 py-1 text-xs font-medium transition-colors border shadow-sm w-24 text-center", statusColor[record.status])}
        >
          {record.status}
        </button>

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

      {/* ROW 2: Scores & Metrics (Aligned to End) */}
      {(hasMetrics || record.confidence) && (
        <div className="mt-2 flex flex-wrap items-center justify-end gap-3 pr-0">
          <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mr-1">Scores:</span>
          
          <MetricSelect
            label="Confidence"
            value={record.confidence}
            onChange={(v) => onChange({ confidence: v as any, updatedAt: new Date().toISOString() })}
          />

          {settings.enabledMetrics.map((metric) => (
            <MetricSelect
              key={metric}
              label={metric}
              value={record.extraMetrics?.[metric] ?? null}
              onChange={(v) => handleMetricChange(metric, v?.toString() || "")}
            />
          ))}
        </div>
      )}
      
      {/* Expanded Notes/Error Log */}
      {expanded && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 pl-9">
          <textarea
            className="rounded-lg border border-slate-700 bg-slate-900/50 p-2 text-xs text-slate-200 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            placeholder="Add task notes..."
            rows={2}
            value={record.notes}
            onChange={(e) => onChange({ notes: e.target.value, updatedAt: new Date().toISOString() })}
          />
          <textarea
            className="rounded-lg border border-slate-700 bg-slate-900/50 p-2 text-xs text-rose-200 placeholder:text-rose-900/50 focus:border-rose-500 focus:outline-none focus:ring-1 focus:ring-rose-500"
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

// Helper component for clean metric dropdowns
function MetricSelect({ label, value, onChange }: { label: string; value: number | null; onChange: (v: number | null) => void }) {
  const displayLabel = label.charAt(0).toUpperCase() + label.slice(1);
  
  return (
    <div className="flex items-center gap-1.5 rounded-md bg-slate-800/40 px-2 py-1 border border-slate-700/50 hover:border-slate-600 transition-colors">
      <span className="text-[11px] font-medium text-slate-400">{displayLabel}</span>
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value ? parseInt(e.target.value, 10) : null)}
        className="bg-transparent text-xs text-sky-300 font-semibold focus:outline-none cursor-pointer"
      >
        <option value="" className="bg-slate-900 text-slate-400">-</option>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
          <option key={n} value={n} className="bg-slate-900 text-slate-200">{n}</option>
        ))}
      </select>
    </div>
  );
}