import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import { db } from "../lib/db";
import { getPlanDays } from "../lib/plan";
import type { PlanDay } from "../lib/types";

export default function Analytics() {
  const [days, setDays] = useState<PlanDay[]>([]);
  const records = useLiveQuery(() => db.progress.toArray(), [], []);

  useEffect(() => { getPlanDays().then(setDays); }, []);

  const recordsByTask = useMemo(
    () => new Map((records ?? []).map((r) => [r.taskId, r])),
    [records]
  );

  const { confidenceBuckets, adherence } = useMemo(() => {
    const conf = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, none: 0 };
    let onTime = 0;
    let late = 0;
    let veryLate = 0;
    for (const d of days) {
      for (const s of d.subtasks) {
        const r = recordsByTask.get(s.subtaskId);
        if (!r) { conf.none++; continue; }
        if (r.confidence) conf[r.confidence]++;
        else conf.none++;
        if (r.completedDate) {
          const planDate = new Date(d.date).getTime();
          const doneDate = new Date(r.completedDate).getTime();
          const diffDays = Math.round((doneDate - planDate) / (1000 * 60 * 60 * 24));
          if (diffDays <= 0) onTime++;
          else if (diffDays <= 3) late++;
          else veryLate++;
        }
      }
    }
    return {
      confidenceBuckets: [
        { name: "1", count: conf[1] },
        { name: "2", count: conf[2] },
        { name: "3", count: conf[3] },
        { name: "4", count: conf[4] },
        { name: "5", count: conf[5] },
        { name: "—", count: conf.none },
      ],
      adherence: { onTime, late, veryLate },
    };
  }, [days, recordsByTask]);

  const completionByCategory = useMemo(() => {
    const map: Record<string, { total: number; done: number }> = {};
    for (const d of days) {
      map[d.category] = map[d.category] ?? { total: 0, done: 0 };
      for (const s of d.subtasks) {
        map[d.category].total++;
        if (recordsByTask.get(s.subtaskId)?.status === "Done") map[d.category].done++;
      }
    }
    return Object.entries(map).map(([cat, v]) => ({
      category: cat, done: v.done, remaining: v.total - v.done,
    }));
  }, [days, recordsByTask]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <p className="text-sm text-slate-400">Confidence, adherence and category completion.</p>
      </div>

      <Card title="Confidence distribution">
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={confidenceBuckets}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="name" stroke="#94a3b8" />
            <YAxis stroke="#94a3b8" allowDecimals={false} />
            <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155" }} />
            <Bar dataKey="count" fill="#38bdf8" />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card title="Adherence (completed vs plan date)">
        <div className="grid grid-cols-3 gap-3 text-center">
          <Stat label="On time" value={adherence.onTime} color="text-emerald-400" />
          <Stat label="Late (≤3d)" value={adherence.late} color="text-amber-400" />
          <Stat label="Very late" value={adherence.veryLate} color="text-rose-400" />
        </div>
      </Card>

      <Card title="Category completion">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={completionByCategory} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis type="number" stroke="#94a3b8" />
            <YAxis type="category" dataKey="category" width={130} stroke="#94a3b8" />
            <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155" }} />
            <Bar dataKey="done" stackId="a" fill="#10b981" />
            <Bar dataKey="remaining" stackId="a" fill="#334155" />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
      <h3 className="mb-3 text-sm font-semibold text-slate-200">{title}</h3>
      {children}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded border border-slate-800 bg-slate-900/60 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`text-2xl font-semibold ${color}`}>{value}</p>
    </div>
  );
}