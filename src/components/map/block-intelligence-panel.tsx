'use client';

import React from 'react';
import { ArrowLeft, Layers, MapPin } from 'lucide-react';
import type { OperationalGridCell } from '@/lib/geo/h3-grid';
import { PriorityBadge } from '@/components/ui/badges';
import { formatRelativeTime } from '@/lib/utils';
import type { IncidentRecord } from '@/types/crisis';

export function BlockIntelligencePanel({
  cell,
  cellIncidents,
  onReturnToGrid,
  onSelectIncident,
  piiMaskingEnabled,
}: {
  cell: OperationalGridCell;
  cellIncidents: IncidentRecord[];
  onReturnToGrid: () => void;
  onSelectIncident: (inc: IncidentRecord) => void;
  piiMaskingEnabled: boolean;
}) {
  const categories = Object.entries(cell.categoryDistribution);

  return (
    <div className="rounded-2xl bg-[var(--bg-surface)] p-4 shadow-sm space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[var(--accent-link)]" />
          <div>
            <div className="font-mono font-semibold text-sm">Block {cell.cellId}</div>
            <div className="text-[11px] text-[var(--text-muted)]">
              H3 Resolution {cell.resolution} • Center: {cell.center[1].toFixed(4)}, {cell.center[0].toFixed(4)}
              {cell.adminArea ? ` • ${cell.adminArea}` : ''}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onReturnToGrid}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] px-3 py-1.5 font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to Grid</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {[
          { label: 'Incoming Messages', val: cell.totalMessages },
          { label: 'Active Incidents', val: cell.activeIncidents },
          { label: 'Critical', val: cell.criticalCount },
          { label: 'High Priority', val: cell.highCount },
          { label: 'Verified Pins', val: cell.verifiedCount },
        ].map((item) => (
          <div key={item.label} className="rounded-xl bg-[var(--bg-elevated)] p-2.5">
            <div className="text-[10px] text-[var(--text-muted)]">{item.label}</div>
            <div className="text-base font-semibold tabular-nums">{item.val}</div>
          </div>
        ))}
      </div>

      {categories.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-[var(--text-muted)] mr-1">Categories:</span>
          {categories.map(([cat, count]) => (
            <span key={cat} className="rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 capitalize font-medium">
              {cat}: {count}
            </span>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Incidents in Selected Cell ({cellIncidents.length})
        </div>
        {cellIncidents.length === 0 ? (
          <div className="rounded-xl bg-[var(--bg-elevated)] p-4 text-center text-[var(--text-muted)]">
            No verified or GPS-located incidents inside this operational cell.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {cellIncidents.map((inc) => (
              <button
                key={inc.id}
                type="button"
                onClick={() => onSelectIncident(inc)}
                className="text-left rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] p-3 space-y-1.5 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold">{inc.incident_code}</span>
                  <PriorityBadge priority={inc.priority} />
                </div>
                <p className="text-[var(--text-primary)] line-clamp-2">
                  {piiMaskingEnabled ? inc.masked_message : inc.original_message}
                </p>
                <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {inc.location.normalized_text || inc.location.raw_text || 'GPS'}
                  </span>
                  <span>{formatRelativeTime(inc.created_at)}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
