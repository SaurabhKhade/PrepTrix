export type Status = "Pending" | "InProgress" | "Done" | "Deferred" | "Skipped";
export type DayStatusOverride = "" | "Done" | "Deferred" | "Skipped";

export type ProgressRecord = {
  taskId: string;
  status: Status;
  completedDate: string | null;
  actualHours: number | null;
  confidence: 1 | 2 | 3 | 4 | 5 | null;
  errorLog: string;
  notes: string;
  mockScore: Record<string, unknown> | null;
  dayNotes: string;
  dayStatusOverride: DayStatusOverride;
  updatedAt: string;
};

export type PlanDay = {
  dayNumber: number;
  date: string;
  dayOfWeek: string;
  dayType: string;
  plannedHours: number;
  phase: string;
  category: string;
  topic: string;
  taskDetails: string;
  subtasks: Array<{
    subtaskId: string;
    subtaskOrder: number;
    subtaskTitle: string;
    subtaskMinutes: number;
  }>;
};

export type MetaRecord = { key: string; value: string };