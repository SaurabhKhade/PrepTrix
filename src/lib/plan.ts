import { db } from "./db";
import { parseCSV } from "./csv";
import type { PlanDay } from "./types";

const PLAN_URL = "/plan/sde2-4month-2027.csv";

export async function ensurePlanLoaded(): Promise<void> {
  const count = await db.progress.count();
  if (count > 0) {
    // Ensure cache is present even if progress exists
    const cached = await db.meta.get("planCache");
    if (cached) return;
  }

  const res = await fetch(PLAN_URL, { cache: "force-cache" });
  if (!res.ok) throw new Error(`Failed to load plan: ${res.status}`);
  const text = await res.text();
  const { mode, tasks, days, warnings } = parseCSV(text);
  if (mode !== "plan") throw new Error("Bundled plan CSV must be plan mode (no SubTask_ID).");
  if (warnings.length) console.info("[preptrix] plan warnings:", warnings);

  await db.transaction("rw", db.progress, db.meta, async () => {
    const fresh = await db.progress.count();
    if (fresh === 0) {
      await db.progress.bulkPut(
        tasks.map((t) => ({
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
        }))
      );
    }
    await db.meta.bulkPut([
      { key: "schemaVersion", value: "2.0" },
      { key: "planLoadedAt", value: new Date().toISOString() },
      { key: "planCache", value: JSON.stringify(days) },
      { key: "planSource", value: PLAN_URL },
    ]);
  });
}

export async function getPlanDays(): Promise<PlanDay[]> {
  const cached = await db.meta.get("planCache");
  if (cached) return JSON.parse(cached.value);
  await ensurePlanLoaded();
  const after = await db.meta.get("planCache");
  if (!after) throw new Error("Plan cache missing");
  return JSON.parse(after.value);
}

export async function resetToPlan(): Promise<void> {
  await db.transaction("rw", db.progress, db.meta, async () => {
    await db.progress.clear();
    await db.meta.delete("planCache");
    await db.meta.delete("planLoadedAt");
  });
  await ensurePlanLoaded();
}

export async function clearAll(): Promise<void> {
  await db.transaction("rw", db.progress, db.meta, async () => {
    await db.progress.clear();
    await db.meta.clear();
  });
}