'use client';

import React from 'react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCrisis } from '@/components/providers/crisis-provider';

const COLORS = ['#ef4444', '#f59e0b', '#3b82f6', '#10b981', '#8b5cf6', '#64748b'];

export default function ReportsAnalyticsPage() {
  const { incidents, t } = useCrisis();

  const countBy = (fn: (i: (typeof incidents)[number]) => string) => {
    const map = new Map<string, number>();
    for (const inc of incidents) {
      const k = fn(inc);
      map.set(k, (map.get(k) || 0) + 1);
    }
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  };

  const byCategory = countBy((i) => i.incident_type);
  const byLanguage = countBy((i) => i.language);
  const byVerification = countBy((i) => i.verification_status);
  const byPriority = countBy((i) => i.priority);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t.nav.reportsAnalytics}</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Operational analytics computed strictly from stored operational records ({incidents.length} total).
        </p>
      </div>

      {incidents.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center text-xs text-[var(--text-muted)]">
          No operational records available yet. Submit reports in Live Incidents to populate analytics.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[
            { title: 'Incident Category Distribution', data: byCategory },
            { title: 'Detected Language Distribution', data: byLanguage },
            { title: 'Priority Distribution', data: byPriority },
            { title: 'Human Verification Breakdown', data: byVerification },
          ].map((chart, cIdx) => (
            <section
              key={chart.title}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3 h-72"
            >
              <h2 className="text-sm font-semibold">{chart.title}</h2>
              <ResponsiveContainer width="100%" height="85%">
                {cIdx % 2 === 0 ? (
                  <BarChart data={chart.data}>
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} width={28} />
                    <Tooltip />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {chart.data.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                ) : (
                  <PieChart>
                    <Pie data={chart.data} dataKey="value" nameKey="name" outerRadius={80} label>
                      {chart.data.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                )}
              </ResponsiveContainer>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
