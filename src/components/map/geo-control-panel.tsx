'use client';

import React, { useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  Filter,
  Globe,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import type { GeoPanelStats, MapFilterState, RegionalActivityRow } from '@/lib/geo/incidents-geojson';
import { isIncidentMappable } from '@/lib/geo/h3-grid';
import { PriorityBadge, LocationStatusBadge } from '@/components/ui/badges';
import { SmoothSelect } from '@/components/ui/smooth-select';
import { cn, formatRelativeTime } from '@/lib/utils';
import type { IncidentRecord } from '@/types/crisis';

type PanelTab = 'overview' | 'feed' | 'unlocated' | 'filters';

export function GeoControlPanel({
  stats,
  regionalActivity,
  incidents,
  filters,
  onChangeFilters,
  onFlyTo,
  onSelectIncident,
  piiMaskingEnabled,
}: {
  stats: GeoPanelStats;
  regionalActivity: RegionalActivityRow[];
  incidents: IncidentRecord[];
  filters: MapFilterState;
  onChangeFilters: (next: MapFilterState) => void;
  onFlyTo: (center: [number, number], zoom?: number) => void;
  onSelectIncident: (inc: IncidentRecord) => void;
  piiMaskingEnabled: boolean;
}) {
  const [tab, setTab] = useState<PanelTab>('overview');

  const unlocatedIncidents = incidents.filter((i) => !isIncidentMappable(i));

  return (
    <div className="flex flex-col h-full rounded-2xl bg-[var(--bg-surface)] shadow-sm overflow-hidden">
      {/* Tab Bar with Smooth Sliding Pill */}
      <div className="grid grid-cols-4 gap-1 p-1.5 bg-[var(--bg-elevated)] text-[11px] font-medium">
        <LayoutGroup id="geo-panel-tabs">
          {(
            [
              { id: 'overview', label: 'Stats', Icon: Globe },
              { id: 'feed', label: 'Live', Icon: Activity },
              { id: 'unlocated', label: `Missing (${unlocatedIncidents.length})`, Icon: ShieldAlert },
              { id: 'filters', label: 'Filters', Icon: Filter },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  'relative z-10 flex items-center justify-center gap-1 rounded-full py-1.5 px-2 transition-colors truncate',
                  active
                    ? 'text-[#F9FBFF]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="geo-panel-pill"
                    transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                    className="absolute inset-0 rounded-full bg-[#334DAF] -z-10 shadow-sm"
                  />
                )}
                <Icon className="h-3 w-3 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </LayoutGroup>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3.5 text-xs">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
        {tab === 'overview' && (
          <>
            {/* Panel A: Global Statistics */}
            <section className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Global Geospatial Statistics
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Incoming Messages', val: stats.totalMessages, tone: 'text-[var(--text-primary)]' },
                  { label: 'Critical Incidents', val: stats.criticalIncidents, tone: 'text-[var(--status-red)]' },
                  { label: 'High Priority', val: stats.highIncidents, tone: 'text-[var(--status-amber)]' },
                  { label: 'Verified / GPS Pins', val: stats.verifiedLocations, tone: 'text-[var(--status-emerald)]' },
                  { label: 'Unverified Locs', val: stats.unverifiedLocations, tone: 'text-[var(--status-amber)]' },
                  { label: 'Missing Locations', val: stats.missingLocations, tone: 'text-[var(--text-muted)]' },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl bg-[var(--bg-elevated)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">{s.label}</div>
                    <div className={cn('text-lg font-semibold tabular-nums mt-0.5', s.tone)}>{s.val}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] px-3 py-2 flex items-center justify-between">
                <span className="text-[11px] text-[var(--text-secondary)]">Active H3 Hotspots</span>
                <span className="font-mono font-semibold">{stats.activeHotspots}</span>
              </div>
            </section>

            {/* Panel B: Geographical Activity */}
            <section className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Geographical Activity
              </div>
              {regionalActivity.length === 0 ? (
                <p className="text-[var(--text-muted)] py-4 text-center">No regional activity recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {regionalActivity.slice(0, 8).map((row) => (
                    <button
                      key={row.regionName}
                      type="button"
                      onClick={() => {
                        if (row.center) onFlyTo(row.center, 11);
                      }}
                      className="w-full text-left rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] p-2.5 space-y-1 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium truncate">{row.regionName}</span>
                        <span className="font-mono text-[11px] font-semibold shrink-0">{row.messageCount} msg</span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[var(--text-muted)]">
                        <span>
                          Crit: <strong className="text-[var(--status-red)]">{row.criticalCount}</strong> • High:{' '}
                          <strong className="text-[var(--status-amber)]">{row.highCount}</strong> • Verified:{' '}
                          {row.verifiedPercent}%
                        </span>
                        <span>{formatRelativeTime(row.latestTimestamp)}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'feed' && (
          <section className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Live Incoming Reports ({incidents.length})
            </div>
            {incidents.length === 0 ? (
              <p className="text-[var(--text-muted)] py-6 text-center">No incoming reports match current filters.</p>
            ) : (
              incidents.slice(0, 20).map((inc) => {
                const mappable = isIncidentMappable(inc);
                return (
                  <button
                    key={inc.id}
                    type="button"
                    onClick={() => {
                      if (mappable && inc.location.longitude !== null && inc.location.latitude !== null) {
                        onFlyTo([inc.location.longitude, inc.location.latitude], 13);
                      }
                      onSelectIncident(inc);
                    }}
                    className="w-full text-left rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] p-3 space-y-1.5 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold">{inc.incident_code}</span>
                        <PriorityBadge priority={inc.priority} />
                      </div>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {formatRelativeTime(inc.created_at)}
                      </span>
                    </div>
                    <p className="text-[var(--text-primary)] line-clamp-2">
                      {piiMaskingEnabled ? inc.masked_message : inc.original_message}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-[var(--text-muted)]">
                      <span>{inc.language}</span>
                      <LocationStatusBadge status={inc.location.verification_status} />
                    </div>
                  </button>
                );
              })
            )}
          </section>
        )}

        {tab === 'unlocated' && (
          <section className="space-y-2.5">
            <div className="rounded-xl bg-amber-500/15 p-2.5 text-[11px] text-[var(--status-amber)] flex items-start gap-2">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>
                Reports without verified coordinates are never placed on the map automatically. Click any report to verify its location.
              </span>
            </div>
            {unlocatedIncidents.length === 0 ? (
              <p className="text-[var(--text-muted)] py-6 text-center">No unlocated reports pending.</p>
            ) : (
              unlocatedIncidents.map((inc) => (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => onSelectIncident(inc)}
                  className="w-full text-left rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] p-3 space-y-1.5 transition-colors"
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
                      {inc.location.raw_text || 'No location text'}
                    </span>
                    <span className="font-medium text-[var(--accent-link)]">Verify →</span>
                  </div>
                </button>
              ))
            )}
          </section>
        )}

        {tab === 'filters' && (
          <section className="space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Map & Statistics Filters
            </div>

            <label className="block space-y-1">
              <span className="text-[var(--text-secondary)]">Region / Location Text</span>
              <input
                type="text"
                value={filters.regionQuery}
                onChange={(e) => onChangeFilters({ ...filters, regionQuery: e.target.value })}
                placeholder="Filter by city, ward, landmark..."
                className="w-full rounded-full bg-[var(--bg-elevated)] px-3 py-1.5 text-xs"
              />
            </label>

            <div className="space-y-1">
              <span className="text-[var(--text-primary)] font-medium block">Priority</span>
              <SmoothSelect
                id="map-priority"
                value={filters.priority}
                onChange={(v) => onChangeFilters({ ...filters, priority: v })}
                options={[
                  { value: 'all', label: 'All Priorities' },
                  { value: 'critical', label: 'Critical' },
                  { value: 'high', label: 'High' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'low', label: 'Low' },
                ]}
              />
            </div>

            <div className="space-y-1">
              <span className="text-[var(--text-primary)] font-medium block">Incident Category</span>
              <SmoothSelect
                id="map-category"
                value={filters.category}
                onChange={(v) => onChangeFilters({ ...filters, category: v })}
                options={[
                  { value: 'all', label: 'All Categories' },
                  ...['flood', 'cyclone', 'fire', 'earthquake', 'medical', 'rescue', 'infrastructure', 'other'].map(
                    (c) => ({ value: c, label: c })
                  ),
                ]}
              />
            </div>

            <div className="space-y-1">
              <span className="text-[var(--text-primary)] font-medium block">Location Verification</span>
              <SmoothSelect
                id="map-verification"
                value={filters.verificationStatus}
                onChange={(v) => onChangeFilters({ ...filters, verificationStatus: v })}
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'operator_verified', label: 'Operator Verified' },
                  { value: 'device_gps', label: 'Live Device GPS' },
                  { value: 'extracted', label: 'Extracted Only' },
                  { value: 'missing', label: 'Missing' },
                ]}
              />
            </div>

            <div className="space-y-1">
              <span className="text-[var(--text-primary)] font-medium block">Detected Language</span>
              <SmoothSelect
                id="map-language"
                value={filters.language}
                onChange={(v) => onChangeFilters({ ...filters, language: v })}
                options={[
                  { value: 'all', label: 'All Languages' },
                  ...['english', 'hindi', 'bengali', 'romanized_bengali', 'romanized_hindi', 'mixed'].map((l) => ({
                    value: l,
                    label: l.replace('_', ' '),
                  })),
                ]}
              />
            </div>

            <div className="space-y-1">
              <span className="text-[var(--text-primary)] font-medium block">Time Range</span>
              <SmoothSelect
                id="map-time"
                value={String(filters.timeRangeHours)}
                onChange={(v) => onChangeFilters({ ...filters, timeRangeHours: Number(v) })}
                options={[
                  { value: '0', label: 'All Time' },
                  { value: '1', label: 'Last 1 Hour' },
                  { value: '6', label: 'Last 6 Hours' },
                  { value: '24', label: 'Last 24 Hours' },
                ]}
              />
            </div>

            <div className="space-y-1">
              <span className="text-[var(--text-primary)] font-medium block">Status</span>
              <SmoothSelect
                id="map-status"
                value={filters.resolutionStatus}
                onChange={(v) =>
                  onChangeFilters({
                    ...filters,
                    resolutionStatus: v as MapFilterState['resolutionStatus'],
                  })
                }
                options={[
                  { value: 'all', label: 'All Incidents' },
                  { value: 'active', label: 'Active Only' },
                  { value: 'resolved', label: 'Resolved Only' },
                ]}
              />
            </div>
          </section>
        )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
