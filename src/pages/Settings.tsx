import { useRef, useState } from "react";
import { db } from "../lib/db";
import { parseCSV, exportProgressCSV, type ImportedTask } from "../lib/csv";
import { clearAll, resetToPlan } from "../lib/plan";
import { downloadFile } from "../lib/utils";
import { useSettings } from "../lib/settings";

type MergeMode = "replace" | "merge" | "cancel";

const AVAILABLE_METRICS = [
  { id: "codestyle", label: "Code Style / Cleanliness" },
  { id: "edgeCases", label: "Edge Case Handling" },
  { id: "optimisation", label: "Optimisation / Complexity" },
  { id: "communication", label: "Communication / Narration" },
];

export default function Settings() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [report, setReport] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  
  const { settings, updateSettings } = useSettings();

  const toggleMetric = (id: string) => {
    const current = settings.enabledMetrics;
    const updated = current.includes(id)
      ? current.filter((m) => m !== id)
      : [...current, id];
    updateSettings({ enabledMetrics: updated });
  };

  const handleFile = async (file: File) => {
    const text = await file.text();
    setPendingText(text);
    setReport([]);
    setError(null);
  };

  const executeImport = async (mode: MergeMode) => {
    if (!pendingText || mode === "cancel") { setPendingText(null); return; }
    setBusy(true);
    try {
      const { mode: kind, tasks, days, warnings } = parseCSV(pendingText);
      const logs: string[] = [];
      logs.push(`Parsed ${tasks.length} subtask rows (${kind} mode).`);
      warnings.forEach((w) => logs.push(`Warning: ${w}`));

      if (mode === "replace") {
        await db.transaction("rw", db.progress, db.meta, async () => {
          await db.progress.clear();
          await db.progress.bulkPut(tasks.map((t) => taskToRecord(t)));
          if (kind === "plan") {
            await db.meta.put({ key: "planCache", value: JSON.stringify(days) });
          }
        });
        logs.push("Replace: all previous progress cleared.");
      } else {
        const existing = await db.progress.toArray();
        const existingById = new Map(existing.map((r) => [r.taskId, r]));
        let applied = 0, skipped = 0;
        await db.transaction("rw", db.progress, async () => {
          for (const t of tasks) {
            const cur = existingById.get(t.subtaskId);
            if (!cur) {
              await db.progress.put(taskToRecord(t));
              applied++;
            } else if (t.updatedAt > cur.updatedAt) {
              await db.progress.put(taskToRecord(t));
              applied++;
            } else {
              skipped++;
            }
          }
        });
        logs.push(`Merge: ${applied} applied, ${skipped} kept (existing newer).`);
      }
      setReport(logs);
      setPendingText(null);
    } catch (e: any) {
      setError(e?.message ?? String(e));
    } finally {
      setBusy(false);
    }
  };

  const exportProgress = async (baseOnly: boolean) => {
    const records = await db.progress.toArray();
    const planDays = (await db.meta.get("planCache"))?.value;
    const days = planDays ? JSON.parse(planDays) : [];
    const byTask = new Map(records.map((r) => [r.taskId, r]));
    const tasks: ImportedTask[] = [];
    
    for (const d of days) {
      for (const s of d.subtasks) {
        const r = byTask.get(s.subtaskId)!;
        tasks.push({
          dayNumber: d.dayNumber, date: d.date, dayOfWeek: d.dayOfWeek, dayType: d.dayType,
          plannedHours: d.plannedHours, phase: d.phase, category: d.category, topic: d.topic,
          taskDetails: d.taskDetails,
          subtaskId: s.subtaskId, subtaskOrder: s.subtaskOrder,
          subtaskTitle: s.subtaskTitle, subtaskMinutes: s.subtaskMinutes,
          status: r.status, completedDate: r.completedDate, notes: r.notes,
          actualHours: r.actualHours, confidence: r.confidence, errorLog: r.errorLog,
          mockScore: r.mockScore ? JSON.stringify(r.mockScore) : null,
          dayNotes: r.dayNotes, dayStatusOverride: r.dayStatusOverride, updatedAt: r.updatedAt,
          extraMetrics: r.extraMetrics || null, // FIXED: Added missing property
        });
      }
    }
    const csv = exportProgressCSV(tasks, baseOnly);
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 16);
    downloadFile(`preptrix-${baseOnly ? "base" : "progress"}-${stamp}.csv`, csv);
  };

  const exportBackup = async () => {
    const progress = await db.progress.toArray();
    const meta = await db.meta.toArray();
    const backup = { schemaVersion: "2.0", exportedAt: new Date().toISOString(), progress, meta };
    downloadFile(`preptrix-backup-${Date.now()}.json`, JSON.stringify(backup, null, 2), "application/json");
  };

  const handleClear = async () => {
    if (!confirm("Delete ALL data (plan + progress)? You can re-download the plan CSV afterwards.")) return;
    await clearAll();
    location.reload();
  };

  const handleReset = async () => {
    if (!confirm("Reset all progress back to plan defaults?")) return;
    await resetToPlan();
    location.reload();
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-slate-400">All data lives in your browser's IndexedDB. Nothing leaves your machine.</p>
      </div>

      <Section title="Extra Tracking Metrics">
        <p className="mb-3 text-sm text-slate-400">
          Select additional metrics you want to track per sub-task. These will appear in the Tracker cards and Analytics graphs.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {AVAILABLE_METRICS.map((metric) => (
            <label key={metric.id} className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.enabledMetrics.includes(metric.id)}
                onChange={() => toggleMetric(metric.id)}
                className="rounded border-slate-700 bg-slate-900 text-sky-500 focus:ring-sky-500 focus:ring-offset-slate-900"
              />
              {metric.label}
            </label>
          ))}
        </div>
      </Section>

      <Section title="Import progress CSV">
        <p className="mb-2 text-sm text-slate-400">
          Accepts the plan CSV (base 12 columns, plan mode) or an exported progress CSV (25 columns, progress mode). See{" "}
          <a href="/import-rules" className="text-sky-400 hover:underline">import rules</a>.
        </p>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          className="text-sm"
        />
        {pendingText && (
          <div className="mt-3 rounded-lg border border-amber-800 bg-amber-950/30 p-3 text-sm">
            <p className="mb-2 text-amber-200">Choose how to apply the import:</p>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => executeImport("replace")} disabled={busy} className="rounded bg-rose-700 px-3 py-1 hover:bg-rose-600">Replace all</button>
              <button onClick={() => executeImport("merge")} disabled={busy} className="rounded bg-sky-700 px-3 py-1 hover:bg-sky-600">Merge (newest wins)</button>
              <button onClick={() => executeImport("cancel")} disabled={busy} className="rounded border border-slate-700 px-3 py-1 hover:bg-slate-800">Cancel</button>
            </div>
          </div>
        )}
        {error && (
          <div className="mt-3 rounded-lg border border-rose-800 bg-rose-950/30 p-3 text-sm text-rose-200">
            <strong>Import rejected:</strong> {error}
          </div>
        )}
        {report.length > 0 && (
          <ul className="mt-3 list-disc pl-5 text-xs text-slate-400">
            {report.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
        )}
      </Section>

      <Section title="Export progress">
        <div className="flex flex-wrap gap-2">
          <button onClick={() => exportProgress(false)} className="rounded bg-sky-700 px-3 py-1 text-sm hover:bg-sky-600">
            Export extended CSV
          </button>
          <button onClick={() => exportProgress(true)} className="rounded border border-slate-700 px-3 py-1 text-sm hover:bg-slate-800">
            Export base CSV
          </button>
          <button onClick={exportBackup} className="rounded border border-slate-700 px-3 py-1 text-sm hover:bg-slate-800">
            Full JSON backup
          </button>
        </div>
      </Section>

      <Section title="Bundled plan">
        <p className="text-sm text-slate-400">
          Download the seed plan CSV that ships with this app. Useful for offline editing or importing into another Preptrix instance.
        </p>
        <a href="/plan/sde2-4month-2027.csv" download className="mt-2 inline-block rounded bg-emerald-700 px-3 py-1 text-sm hover:bg-emerald-600">
          Download plan CSV
        </a>
      </Section>

      <Section title="Danger zone">
        <div className="flex flex-wrap gap-2">
          <button onClick={handleReset} className="rounded bg-amber-700 px-3 py-1 text-sm hover:bg-amber-600">Reset progress to plan</button>
          <button onClick={handleClear} className="rounded bg-rose-700 px-3 py-1 text-sm hover:bg-rose-600">Clear all data</button>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
      <h3 className="mb-2 text-sm font-semibold text-slate-200">{title}</h3>
      {children}
    </div>
  );
}

function taskToRecord(t: ImportedTask) {
  return {
    taskId: t.subtaskId,
    status: t.status as any,
    completedDate: t.completedDate,
    actualHours: t.actualHours,
    confidence: t.confidence as any,
    errorLog: t.errorLog,
    notes: t.notes,
    mockScore: t.mockScore ? JSON.parse(t.mockScore) : null,
    dayNotes: t.dayNotes,
    dayStatusOverride: t.dayStatusOverride as any,
    updatedAt: t.updatedAt,
    extraMetrics: t.extraMetrics, // Ensure this is saved to IndexedDB
  };
}