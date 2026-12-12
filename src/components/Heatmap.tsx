import type { PlanDay, ProgressRecord } from "../lib/types";
import { classNames, getDayStatus } from "../lib/utils";

type Props = {
  days: PlanDay[];
  recordsByTask: Map<string, ProgressRecord>;
};

const COLOR: Record<string, string> = {
  Done: "bg-emerald-500",
  InProgress: "bg-amber-400",
  Deferred: "bg-orange-500",
  Skipped: "bg-rose-500",
  Pending: "bg-slate-700",
  Empty: "bg-slate-800/40",
};

export function Heatmap({ days, recordsByTask }: Props) {
  if (days.length === 0) return null;

  const firstDate = new Date(days[0].date);
  const startDow = (firstDate.getDay() + 6) % 7; // Monday = 0

  const columns: Array<Array<PlanDay | null>> = [];
  let current: Array<PlanDay | null> = Array(startDow).fill(null);

  for (const d of days) {
    if (current.length === 7) {
      columns.push(current);
      current = [];
    }
    current.push(d);
  }
  if (current.length) {
    while (current.length < 7) current.push(null);
    columns.push(current);
  }

  return (
    <div className="overflow-x-auto">
      <div className="flex gap-1">
        {columns.map((col, ci) => (
          <div key={ci} className="flex flex-col gap-1">
            {col.map((day, ri) => {
              if (!day) return <div key={ri} className="h-4 w-4 rounded-sm bg-transparent" />;
              const status = getDayStatus(day, recordsByTask);
              return (
                <div
                  key={ri}
                  title={`Day ${day.dayNumber} · ${day.date} · ${day.topic}`}
                  className={classNames("h-4 w-4 rounded-sm", COLOR[status] || COLOR.Pending)}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}