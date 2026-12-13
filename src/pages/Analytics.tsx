import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import { db } from "../lib/db";
import { getPlanDays } from "../lib/plan";
import type { PlanDay } from "../lib/types";
import { useSettings } from "../lib/settings";

export default function Analytics() {
  const [days, setDays] = useState<PlanDay[]>([]);
  const records = useLiveQuery(() => db.progress.toArray(), [], []);
  const { settings } = useSettings();

  useEffect(() => { getPlanDays().then(setDays); }, []);

  const recordsByTask = useMemo(
    () => new Map((records ?? []).map((r) => [r.taskId, r])),
    [records]
  );

  const { confidenceBuckets, adherence, extraMetricsData } = useMemo(() => {
    const conf = Array.from({ length: 10 }, (_, i) => ({ name: `${i + 1}`, count: 0 }));
    let noneCount = 0;
    let onTime = 0;
    let late = 0;
    let veryLate = 0;

    const metricsSums: Record<string, { sum: number; count: number }> = {};
    settings.enabledMetrics.forEach(m => metricsSums[m] = { sum: 0, count: 0 });

    for (const d of days) {
      for (const s of d.subtasks) {
        const r = recordsByTask.get(s.subtaskId);
        if (!r) { noneCount++; continue; }
        
        // Confidence
        if (r.confidence && r.confidence >= 1 && r.confidence <= 10) conf[r.confidence - 1].count++;
        else noneCount++;

        // Adherence
        if (r.completedDate) {
          const planDate = new Date(d.date).getTime();
          const doneDate = new Date(r.completedDate).getTime();
          const diffDays = Math.round((doneDate - planDate) / (1000 * 60 * 60 * 24));
          if (diffDays <= 0) onTime++;
          else if (diffDays <= 3) late++;
          else veryLate++;
        }

        // Extra Metrics
        if (r.extraMetrics) {
          Object.entries(r.extraMetrics).forEach(([key, val]) => {
            if (metricsSums[key] && typeof val === 'number') {
              metricsSums[key].sum += val;
              metricsSums[key].count++;
            }
          });
        }
      }
    }

    return {
      confidenceBuckets: [...conf, { name: "None", count: noneCount }],
      adherence: { onTime, late, veryLate },
      extraMetricsData: Object.entries(metricsSums)
        .filter(([_, data]) => data.count > 0)
        .map(([key, data]) => ({
          name: key.charAt(0).toUpperCase() + key.slice(1), // Capitalize name
          average: Number((data.sum / data.count).toFixed(1))
        }))
    };
  }, [days, recordsByTask, settings.enabledMetrics]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <p className="text-sm text-slate-400">Confidence, adherence and custom metrics.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Confidence Distribution (1-10)">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={confidenceBuckets}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#1e293b' }} />
              <Bar dataKey="count" fill="#38bdf8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Adherence (completed vs plan date)">
          <div className="grid grid-cols-3 gap-3 text-center mt-6">
            <Stat label="On time" value={adherence.onTime} color="text-emerald-400" />
            <Stat label="Late (≤3d)" value={adherence.late} color="text-amber-400" />
            <Stat label="Very late" value={adherence.veryLate} color="text-rose-400" />
          </div>
        </Card>
      </div>

      {extraMetricsData.length > 0 && (
        <Card title="Average Custom Metrics (1-10)">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={extraMetricsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} domain={[0, 10]} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#1e293b' }} />
              <Bar dataKey="average" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}
    </div>
  );
}

// Custom Tooltip to fix the ugly white Recharts default
function CustomTooltip({ active, payload, label }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-slate-700 bg-slate-900 p-3 shadow-xl">
        <p className="text-sm font-medium text-slate-300 mb-1">{label}</p>
        <p className="text-sm font-bold text-sky-400">
          {payload[0].name}: {payload[0].value}
        </p>
      </div>
    );
  }
  return null;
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