'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, ChevronDown, Calendar, X } from 'lucide-react';
import { PriorityBadge } from '@/components/ui/badges';
import { cn } from '@/lib/utils';
import type { IncidentRecord } from '@/types/crisis';

interface DayCell {
  dateKey: string; // YYYY-MM-DD
  label: string;
  count: number;
  incidents: IncidentRecord[];
}

const WEEKS = 20;
const DAYS_PER_WEEK = 7;

export function DailyResolutionTracker({
  incidents,
  onSelectIncident,
}: {
  incidents: IncidentRecord[];
  onSelectIncident?: (inc: IncidentRecord) => void;
}) {
  const [anchorIso, setAnchorIso] = useState<string | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setAnchorIso(new Date().toISOString().slice(0, 10));
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const resolvedIncidents = useMemo(
    () => incidents.filter((i) => i.resolution_status === 'resolved'),
    [incidents]
  );

  const { columns, todayKey, todayCount } = useMemo(() => {
    const baseDate = anchorIso ? new Date(`${anchorIso}T00:00:00`) : new Date('2026-12-05T00:00:00');
    const tKey = baseDate.toISOString().slice(0, 10);

    // Group resolved incidents by YYYY-MM-DD
    const byDate = new Map<string, IncidentRecord[]>();
    for (const inc of resolvedIncidents) {
      const dStr = (inc.resolved_at || inc.updated_at || inc.created_at).slice(0, 10);
      const list = byDate.get(dStr) || [];
      list.push(inc);
      byDate.set(dStr, list);
    }

    const mondayOffset = (baseDate.getDay() + 6) % 7; // 0 = Mon .. 6 = Sun
    const currentWeekMonday = new Date(baseDate);
    currentWeekMonday.setDate(baseDate.getDate() - mondayOffset);
    const startMonday = new Date(currentWeekMonday);
    startMonday.setDate(currentWeekMonday.getDate() - (WEEKS - 1) * DAYS_PER_WEEK);

    const cols: DayCell[][] = [];
    for (let w = 0; w < WEEKS; w++) {
      const col: DayCell[] = [];
      for (let dIdx = 0; dIdx < DAYS_PER_WEEK; dIdx++) {
        const d = new Date(startMonday);
        d.setDate(startMonday.getDate() + w * DAYS_PER_WEEK + dIdx);
        if (d > baseDate) break;
        const key = d.toISOString().slice(0, 10);
        const items = byDate.get(key) || [];
        col.push({
          dateKey: key,
          label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }),
          count: items.length,
          incidents: items,
        });
      }
      if (col.length > 0) cols.push(col);
    }

    return {
      columns: cols,
      todayKey: tKey,
      todayCount: (byDate.get(tKey) || []).length,
    };
  }, [anchorIso, resolvedIncidents]);

  const selectedCell = useMemo(() => {
    if (!selectedDateKey) return null;
    for (const col of columns) {
      const found = col.find((c) => c.dateKey === selectedDateKey);
      if (found) return found;
    }
    return null;
  }, [columns, selectedDateKey]);

  const getCellColor = (count: number, isSelected: boolean) => {
    if (isSelected) return 'bg-[#F9FBFF] ring-2 ring-[#334DAF]';
    if (count === 0) return 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)]';
    if (count === 1) return 'bg-[#7096D1]/70 hover:bg-[#7096D1]';
    if (count <= 3) return 'bg-[#334DAF]/85 hover:bg-[#334DAF]';
    return 'bg-[#334DAF] hover:bg-[#1e3a8a]';
  };

  return (
    <section className="rounded-[26px] bg-[var(--bg-surface)] p-5 shadow-sm space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-[var(--bg-elevated)] flex items-center justify-center shadow-sm">
            <CheckCircle2 className="h-5 w-5 text-[var(--status-emerald)]" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight">Daily Help &amp; Resolution Tracker</h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Click any day square to smoothly expand resolved emergency details
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setSelectedDateKey((prev) => (prev === todayKey ? null : todayKey))}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] px-3.5 py-1.5 font-medium"
          >
            <Calendar className="h-3.5 w-3.5 text-[var(--accent-link)]" />
            <span>Today: {todayCount} resolved</span>
            <motion.span
              animate={{ rotate: selectedDateKey === todayKey ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </motion.span>
          </button>

          <div className="rounded-full bg-[#334DAF] text-[#F9FBFF] px-3.5 py-1.5 font-semibold shadow-sm">
            Total Resolved: {resolvedIncidents.length}
          </div>
        </div>
      </div>

      {/* Heatmap Grid */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex items-start gap-2 min-w-full">
          {/* Day of Week Labels */}
          <div className="grid grid-rows-7 gap-1.5 text-[10px] font-medium text-[var(--text-secondary)] pr-1.5 select-none">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
              <span key={day} className="h-3.5 sm:h-4 flex items-center leading-none">
                {day}
              </span>
            ))}
          </div>

          {/* 20 Weeks × 7 Days Matrix */}
          <div className="grid grid-flow-col auto-cols-max gap-1.5 flex-1">
            {columns.map((col, cIdx) => (
              <div key={cIdx} className="grid grid-rows-7 gap-1.5">
                {col.map((cell) => {
                  const isSel = selectedDateKey === cell.dateKey;
                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() => setSelectedDateKey(isSel ? null : cell.dateKey)}
                      title={`${cell.label}: ${cell.count} help(s) resolved`}
                      aria-label={`${cell.label}: ${cell.count} resolved`}
                      className={cn(
                        'h-3.5 w-3.5 sm:h-4 sm:w-4 rounded-[4px] transition-all duration-150',
                        getCellColor(cell.count, isSel)
                      )}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Smooth Expanding Day Details Panel */}
      <AnimatePresence initial={false}>
        {selectedCell && (
          <motion.div
            key={selectedCell.dateKey}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="rounded-2xl bg-[var(--bg-elevated)] p-4 space-y-3 text-xs mt-1">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-sm">{selectedCell.label}</span>
                  <span className="ml-2 text-[var(--text-muted)]">
                    • {selectedCell.count} help(s) resolved
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDateKey(null)}
                  className="h-7 w-7 rounded-full bg-[var(--bg-surface)] flex items-center justify-center"
                  aria-label="Close day details"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {selectedCell.incidents.length === 0 ? (
                <p className="text-[var(--text-muted)] py-2">
                  No incidents marked resolved on {selectedCell.label}.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {selectedCell.incidents.map((inc) => (
                    <button
                      key={inc.id}
                      type="button"
                      onClick={() => onSelectIncident?.(inc)}
                      className="text-left rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] p-3 space-y-1.5 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold">{inc.incident_code}</span>
                        <PriorityBadge priority={inc.priority} />
                      </div>
                      <p className="text-[var(--text-primary)] line-clamp-2">{inc.masked_message}</p>
                      <div className="text-[10px] text-[var(--text-muted)]">
                        Category: {inc.incident_type} • Verified by: {inc.verified_by || 'Operator'}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
