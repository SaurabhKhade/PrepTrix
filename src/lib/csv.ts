import Papa from "papaparse";
import { ImportError, parseSubTasks, validateDurationSum } from "./subtasks";
import type { PlanDay } from "./types";

export const BASE_COLUMNS = [
  "Day_Number", "Date", "Day_Of_Week", "Day_Type", "Planned_Hours",
  "Phase", "Category", "Topic", "Task_Details", "Status",
  "Completed_Date", "Notes",
] as const;

export const EXTENDED_COLUMNS = [
  "SubTasks", "SubTask_ID", "SubTask_Order", "SubTask_Title",
  "SubTask_Planned_Minutes", "Actual_Hours", "Confidence_1_5", // Keep name for backward compat, but allow 1-10
  "Error_Log", "Mock_Score", "Day_Notes", "Day_Status_Override",
  "Updated_At", "Schema_Version", "Extra_Metrics"
] as const;

export const ALL_COLUMNS = [...BASE_COLUMNS, ...EXTENDED_COLUMNS];

const STATUS_VALUES = ["Pending", "InProgress", "Done", "Deferred", "Skipped"] as const;
const DAY_OVERRIDES = ["", "Done", "Deferred", "Skipped"] as const;

export type ImportedTask = {
  dayNumber: number;
  date: string;
  dayOfWeek: string;
  dayType: string;
  plannedHours: number;
  phase: string;
  category: string;
  topic: string;
  taskDetails: string;
  subtaskId: string;
  subtaskOrder: number;
  subtaskTitle: string;
  subtaskMinutes: number;
  status: string;
  completedDate: string | null;
  notes: string;
  actualHours: number | null;
  confidence: number | null;
  errorLog: string;
  mockScore: string | null;
  dayNotes: string;
  dayStatusOverride: string;
  updatedAt: string;
  extraMetrics: Record<string, number> | null; // ADDED
};

export type ParseResult = {
  mode: "plan" | "progress";
  tasks: ImportedTask[];
  days: PlanDay[];
  warnings: string[];
};

type Row = Record<string, string>;

export function parseCSV(text: string): ParseResult {
  const parsed = Papa.parse<Row>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.replace(/^\uFEFF/, "").trim(),
  });

  if (parsed.errors.length > 0) {
    throw new ImportError(
      "CSV_PARSE",
      `CSV parse error: ${parsed.errors[0].message} (line ${parsed.errors[0].row})`
    );
  }

  const headers = parsed.meta.fields ?? [];
  const missingBase = BASE_COLUMNS.filter((c) => !headers.includes(c));
  if (missingBase.length > 0) {
    throw new ImportError("MISSING_COLUMNS", `Missing required base column(s): ${missingBase.join(", ")}`);
  }

  const hasSubTaskId = headers.includes("SubTask_ID");
  const filledIds = parsed.data.filter((r) => (r["SubTask_ID"] ?? "").trim() !== "").length;
  const isProgress = hasSubTaskId && filledIds > 0;

  if (isProgress && filledIds !== parsed.data.length) {
    throw new ImportError("MIXED_MODE", "Some rows have SubTask_ID and some do not. Use one mode per file.");
  }

  const mode: "plan" | "progress" = isProgress ? "progress" : "plan";
  const tasks: ImportedTask[] = [];
  const warnings: string[] = [];
  const seenIds = new Set<string>();
  const seenPlanDays = new Set<number>();
  const daysMap = new Map<number, PlanDay>();

  parsed.data.forEach((row, idx) => {
    const line = idx + 2;
    const dayRaw = (row["Day_Number"] ?? "").trim();
    const dayNum = parseInt(dayRaw, 10);
    if (!Number.isFinite(dayNum) || dayNum < 1) {
      throw new ImportError("BAD_DAY", `Line ${line}: invalid Day_Number "${dayRaw}"`, line);
    }
    const date = (row["Date"] ?? "").trim();
    if (!/^\d{4}-\d{2}-\d{2}/.test(date)) {
      throw new ImportError("BAD_DATE", `Line ${line}: invalid Date "${date}"`, line);
    }
    const dayOfWeek = (row["Day_Of_Week"] ?? "").trim();
    const dayType = (row["Day_Type"] ?? "").trim();
    const plannedHours = (row["Planned_Hours"] ?? "").trim() ? parseFloat(row["Planned_Hours"]) : 0;
    const phase = (row["Phase"] ?? "").trim();
    const category = (row["Category"] ?? "").trim();
    const topic = (row["Topic"] ?? "").trim();
    const taskDetails = (row["Task_Details"] ?? "").trim();

    const status = (row["Status"] ?? "Pending").trim() || "Pending";
    if (!STATUS_VALUES.includes(status as any)) {
      throw new ImportError("BAD_STATUS", `Line ${line}: invalid Status "${status}"`, line);
    }
    const completedDate = (row["Completed_Date"] ?? "").trim() || null;
    if (completedDate && !/^\d{4}-\d{2}-\d{2}/.test(completedDate)) {
      throw new ImportError("BAD_DATE", `Line ${line}: invalid Completed_Date "${completedDate}"`, line);
    }
    
    // UPDATED: Allow 1-10 for confidence
    const confRaw = (row["Confidence_1_5"] ?? "").trim();
    let confidence: number | null = null;
    if (confRaw) {
      const n = parseInt(confRaw, 10);
      if (!Number.isFinite(n) || n < 1 || n > 10) {
        throw new ImportError("BAD_CONFIDENCE", `Line ${line}: Confidence_1_5 must be 1–10`, line);
      }
      confidence = n;
    }

    // ADDED: Parse Extra_Metrics
    const extraMetricsRaw = (row["Extra_Metrics"] ?? "").trim();
    let extraMetrics = null;
    if (extraMetricsRaw) {
      try {
        extraMetrics = JSON.parse(extraMetricsRaw);
      } catch {
        throw new ImportError("BAD_METRICS", `Line ${line}: Extra_Metrics must be valid JSON`, line);
      }
    }

    const mockRaw = (row["Mock_Score"] ?? "").trim() || null;
    if (mockRaw) {
      try { JSON.parse(mockRaw); } catch {
        throw new ImportError("BAD_MOCK", `Line ${line}: Mock_Score must be valid JSON`, line);
      }
    }
    const dayStatusOverride = (row["Day_Status_Override"] ?? "").trim();
    if (dayStatusOverride && !DAY_OVERRIDES.includes(dayStatusOverride as any)) {
      throw new ImportError("BAD_DAY_OVERRIDE", `Line ${line}: invalid Day_Status_Override "${dayStatusOverride}"`, line);
    }
    const actualHours = (row["Actual_Hours"] ?? "").trim() ? parseFloat(row["Actual_Hours"]) : null;
    const notes = (row["Notes"] ?? "").trim();
    const errorLog = (row["Error_Log"] ?? "").trim();
    const dayNotes = (row["Day_Notes"] ?? "").trim();
    const updatedAt = (row["Updated_At"] ?? new Date().toISOString()).trim();

    if (mode === "progress") {
      const subId = (row["SubTask_ID"] ?? "").trim();
      if (!subId) throw new ImportError("EMPTY_ID", `Line ${line}: SubTask_ID empty`, line);
      if (seenIds.has(subId)) throw new ImportError("DUP_ID", `Line ${line}: duplicate SubTask_ID "${subId}"`, line);
      seenIds.add(subId);

      tasks.push({
        dayNumber: dayNum, date, dayOfWeek, dayType, plannedHours, phase, category, topic, taskDetails,
        subtaskId: subId,
        subtaskOrder: parseInt((row["SubTask_Order"] ?? "1").trim(), 10) || 1,
        subtaskTitle: (row["SubTask_Title"] ?? "").trim(),
        subtaskMinutes: parseInt((row["SubTask_Planned_Minutes"] ?? "0").trim(), 10) || 0,
        status, completedDate, notes, actualHours, confidence, errorLog, mockScore: mockRaw, dayNotes, dayStatusOverride, updatedAt,
        extraMetrics, // ADDED
      });
    } else {
      if (seenPlanDays.has(dayNum)) throw new ImportError("DUP_DAY", `Line ${line}: duplicate Day_Number ${dayNum}`, line);
      seenPlanDays.add(dayNum);

      const subsRaw = (row["SubTasks"] ?? "").trim();
      let subtasks;
      if (subsRaw) {
        subtasks = parseSubTasks(subsRaw, dayNum, line);
        const warn = validateDurationSum(subtasks, plannedHours, dayNum, line);
        if (warn) warnings.push(warn);
      } else if (taskDetails) {
        subtasks = [{
          id: `d${String(dayNum).padStart(3, "0")}-s1`,
          order: 1,
          title: taskDetails,
          plannedMinutes: Math.round(plannedHours * 60) || 60,
        }];
      } else {
        throw new ImportError("EMPTY_ROW", `Line ${line}, Day ${dayNum}: Task_Details and SubTasks both empty`, line);
      }

      const dayEntry: PlanDay = {
        dayNumber: dayNum, date, dayOfWeek, dayType, plannedHours, phase, category, topic, taskDetails,
        subtasks: [],
      };

      for (const sub of subtasks) {
        if (seenIds.has(sub.id)) throw new ImportError("DUP_ID", `Line ${line}: duplicate SubTask_ID "${sub.id}"`, line);
        seenIds.add(sub.id);
        tasks.push({
          dayNumber: dayNum, date, dayOfWeek, dayType, plannedHours, phase, category, topic, taskDetails,
          subtaskId: sub.id, subtaskOrder: sub.order, subtaskTitle: sub.title, subtaskMinutes: sub.plannedMinutes,
          status: "Pending", completedDate: null, notes: "", actualHours: null, confidence: null,
          errorLog: "", mockScore: null, dayNotes: "", dayStatusOverride: "", updatedAt: new Date().toISOString(),
          extraMetrics: null, // ADDED default
        });
        dayEntry.subtasks.push({
          subtaskId: sub.id, subtaskOrder: sub.order,
          subtaskTitle: sub.title, subtaskMinutes: sub.plannedMinutes,
        });
      }

      daysMap.set(dayNum, dayEntry);
    }
  });

  return { mode, tasks, days: Array.from(daysMap.values()), warnings };
}

export function exportProgressCSV(tasks: ImportedTask[], baseOnly: boolean): string {
  if (baseOnly) {
    const byDay = new Map<number, ImportedTask[]>();
    for (const t of tasks) {
      const arr = byDay.get(t.dayNumber) ?? [];
      arr.push(t);
      byDay.set(t.dayNumber, arr);
    }
    const rows = Array.from(byDay.entries())
      .sort(([a], [b]) => a - b)
      .map(([day, ts]) => {
        const first = ts[0];
        const allDone = ts.every((t) => t.status === "Done");
        const anyProgress = ts.some((t) => t.status === "InProgress" || t.status === "Done");
        const status = allDone ? "Done" : anyProgress ? "InProgress" : "Pending";
        const dates = ts.map((t) => t.completedDate).filter(Boolean).sort();
        
        return {
          Day_Number: String(day),
          Date: first.date,
          Day_Of_Week: first.dayOfWeek,
          Day_Type: first.dayType,
          Planned_Hours: String(first.plannedHours),
          Phase: first.phase,
          Category: first.category,
          Topic: first.topic,
          Task_Details: first.taskDetails,
          Status: status,
          Completed_Date: dates[dates.length - 1] ?? "",
          Notes: ts.map((t) => t.notes).filter(Boolean).join(" | "),
        };
      });
    return "\uFEFF" + Papa.unparse(rows, { columns: [...BASE_COLUMNS] });
  }

  const rows = tasks.map((t) => ({
    Day_Number: String(t.dayNumber),
    Date: t.date,
    Day_Of_Week: t.dayOfWeek,
    Day_Type: t.dayType,
    Planned_Hours: String(t.plannedHours),
    Phase: t.phase,
    Category: t.category,
    Topic: t.topic,
    Task_Details: t.taskDetails,
    Status: t.status,
    Completed_Date: t.completedDate ?? "",
    Notes: t.notes,
    SubTasks: "",
    SubTask_ID: t.subtaskId,
    SubTask_Order: String(t.subtaskOrder),
    SubTask_Title: t.subtaskTitle,
    SubTask_Planned_Minutes: String(t.subtaskMinutes),
    Actual_Hours: t.actualHours != null ? String(t.actualHours) : "",
    Confidence_1_5: t.confidence != null ? String(t.confidence) : "",
    Error_Log: t.errorLog,
    Mock_Score: t.mockScore ?? "",
    Day_Notes: t.dayNotes,
    Day_Status_Override: t.dayStatusOverride,
    Updated_At: t.updatedAt,
    Schema_Version: "2.0",
    Extra_Metrics: t.extraMetrics ? JSON.stringify(t.extraMetrics) : "",
  }));
  return "\uFEFF" + Papa.unparse(rows, { columns: [...ALL_COLUMNS] });
}