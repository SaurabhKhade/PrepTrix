export type SubTask = {
  id: string;
  order: number;
  title: string;
  plannedMinutes: number;
};

export class ImportError extends Error {
  constructor(public code: string, message: string, public line?: number) {
    super(message);
    this.name = "ImportError";
  }
}

const TIME_RE =
  /^\s*(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes)\s*[:\-–]?\s*(.+?)\s*$/i;

const UNIT_TO_MIN: Record<string, number> = {
  h: 60, hr: 60, hrs: 60, hour: 60, hours: 60,
  m: 1, min: 1, mins: 1, minute: 1, minutes: 1,
};

export function parseSubTasks(raw: string, dayNumber: number, csvLine: number): SubTask[] {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    throw new ImportError(
      "EMPTY_SUBTASKS",
      `Line ${csvLine}, Day ${dayNumber}: SubTasks is empty`,
      csvLine
    );
  }

  const segments = trimmed.split("||").map((s) => s.trim()).filter((s) => s.length > 0);

  if (segments.length === 0) {
    throw new ImportError(
      "EMPTY_SUBTASKS",
      `Line ${csvLine}, Day ${dayNumber}: SubTasks has no segments`,
      csvLine
    );
  }

  const subtasks: SubTask[] = [];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const m = TIME_RE.exec(seg);
    if (!m) {
      throw new ImportError(
        "BAD_SEGMENT",
        `Line ${csvLine}, Day ${dayNumber}, segment ${i + 1}: "${seg}" — expected "{time} {title}" e.g. "25m derive invariants"`,
        csvLine
      );
    }
    const [, numStr, unitRaw, titleRaw] = m;
    const unit = unitRaw.toLowerCase();
    const minutes = Math.round(parseFloat(numStr) * (UNIT_TO_MIN[unit] ?? 0));
    if (minutes <= 0) {
      throw new ImportError("BAD_SEGMENT", `Line ${csvLine}, Day ${dayNumber}, segment ${i + 1}: duration must be > 0`, csvLine);
    }
    const title = titleRaw.trim();
    if (!title) {
      throw new ImportError("BAD_SEGMENT", `Line ${csvLine}, Day ${dayNumber}, segment ${i + 1}: title empty`, csvLine);
    }
    subtasks.push({
      id: `d${String(dayNumber).padStart(3, "0")}-s${i + 1}`,
      order: i + 1,
      title,
      plannedMinutes: minutes,
    });
  }
  return subtasks;
}

export function validateDurationSum(
  subs: SubTask[],
  plannedHours: number | null,
  dayNumber: number,
  csvLine: number
): string | null {
  if (plannedHours == null) return null;
  const expected = Math.round(plannedHours * 60);
  const actual = subs.reduce((a, s) => a + s.plannedMinutes, 0);
  if (Math.abs(actual - expected) > 5) {
    return `Line ${csvLine}, Day ${dayNumber}: subtask minutes ${actual} ≠ Planned_Hours×60 (${expected}); allowed ±5`;
  }
  return null;
}