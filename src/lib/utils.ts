import { format } from "date-fns";
import type { PlanDay, ProgressRecord } from "./types";

export const today = () => format(new Date(), "yyyy-MM-dd");

export const formatDate = (iso: string, fmt = "EEE, MMM d") => {
  try { return format(new Date(iso), fmt); } catch { return iso; }
};

export function downloadFile(filename: string, content: string, mime = "text/csv") {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function classNames(...args: (string | false | null | undefined)[]) {
  return args.filter(Boolean).join(" ");
}

export const statusColor: Record<string, string> = {
  Pending: "text-slate-400 bg-slate-800/40 border-slate-700/60",
  InProgress: "text-amber-300 bg-amber-500/10 border-amber-500/20",
  Done: "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
  Deferred: "text-orange-300 bg-orange-500/10 border-orange-500/20",
  Skipped: "text-rose-300 bg-rose-500/10 border-rose-500/20",
};

export const statusDot: Record<string, string> = {
  Pending: "bg-slate-600",
  InProgress: "bg-amber-400",
  Done: "bg-emerald-400",
  Deferred: "bg-orange-400",
  Skipped: "bg-rose-400",
};

export type DayStatus = "Pending" | "InProgress" | "Done" | "Deferred" | "Skipped";

export function getDayStatus(day: PlanDay, recordsByTask: Map<string, ProgressRecord>): DayStatus {
  const recs = day.subtasks.map((s) => recordsByTask.get(s.subtaskId)).filter(Boolean) as ProgressRecord[];
  if (recs.length === 0) return "Pending";

  const override = recs[0].dayStatusOverride;
  if (override === "Done") return "Done";
  if (override === "Deferred") return "Deferred";
  if (override === "Skipped") return "Skipped";

  const doneCount = recs.filter((r) => r.status === "Done").length;
  if (doneCount === recs.length && recs.length > 0) return "Done";
  if (doneCount > 0) return "InProgress";
  return "Pending";
}

export function getCategoryColor(category: string) {
  if (category === "DSA") return "bg-sky-500/10 text-sky-400 border-sky-500/20";
  if (category === "HLD") return "bg-purple-500/10 text-purple-400 border-purple-500/20";
  if (category === "LLD") return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
  if (category === "Systems") return "bg-amber-500/10 text-amber-400 border-amber-500/20";
  if (category === "AI Systems") return "bg-pink-500/10 text-pink-400 border-pink-500/20";
  if (category === "Mock & Review") return "bg-indigo-500/10 text-indigo-400 border-indigo-500/20";
  if (category === "Behavioral & Career") return "bg-teal-500/10 text-teal-400 border-teal-500/20";
  if (category.includes("Consolidation")) return "bg-slate-500/10 text-slate-300 border-slate-500/20";
  return "bg-slate-800 text-slate-300 border-slate-700";
}