'use client';

import React from 'react';
import { CheckCircle2, PackageCheck, ShieldAlert, XCircle } from 'lucide-react';
import { useCrisis } from '@/components/providers/crisis-provider';
import { PriorityBadge } from '@/components/ui/badges';

const ALL_CATEGORIES = [
  { key: 'rescue_teams', label: 'Rescue Teams' },
  { key: 'boats', label: 'Boats' },
  { key: 'ambulances', label: 'Ambulances' },
  { key: 'medical_supplies', label: 'Medical Supplies' },
  { key: 'food_and_water', label: 'Food and Water' },
  { key: 'temporary_shelters', label: 'Temporary Shelters' },
  { key: 'emergency_transport', label: 'Emergency Transport' },
  { key: 'communication_equipment', label: 'Communication Equipment' },
];

export default function ResourcePlannerPage() {
  const { t, resourceSuggestions, resourceInventory, incidents, approveResource } = useCrisis();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t.nav.resourcePlanner}</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Advisory resource suggestions only. No automatic dispatch. Inventory shows &quot;unknown&quot; unless configured.
        </p>
      </div>

      {/* Category Inventory Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {ALL_CATEGORIES.map((cat) => {
          const items = resourceInventory.filter((i) => i.category === cat.key);
          const status = items.length === 0 ? 'Unknown' : items[0].availability_status;
          return (
            <div
              key={cat.key}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 space-y-1"
            >
              <div className="text-xs font-medium">{cat.label}</div>
              <div className="text-[11px] text-[var(--text-muted)]">Availability: {status}</div>
            </div>
          );
        })}
      </div>

      {/* Recommendations Table */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <PackageCheck className="h-4 w-4 text-blue-400" />
          <span>Incident Resource Suggestions ({resourceSuggestions.length})</span>
        </div>

        {resourceSuggestions.length === 0 ? (
          <div className="rounded-md border border-dashed border-[var(--border-strong)] p-8 text-center text-xs text-[var(--text-muted)]">
            No resource recommendations generated yet. Ingest operational reports to see advisory resource suggestions.
          </div>
        ) : (
          <div className="space-y-2.5">
            {resourceSuggestions.map((sug) => {
              const inc = incidents.find((i) => i.id === sug.incident_id);
              return (
                <div
                  key={sug.id}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold">{inc?.incident_code || sug.incident_id}</span>
                      {inc && <PriorityBadge priority={inc.priority} />}
                      <span className="rounded bg-[var(--bg-muted)] px-2 py-0.5 font-medium capitalize">
                        {sug.category.replace(/_/g, ' ')}
                        {sug.suggested_quantity ? ` (Suggested qty: ${sug.suggested_quantity})` : ''}
                      </span>
                      <span className="text-[var(--text-muted)]">
                        Inventory: <strong className="uppercase">{sug.availability_status}</strong>
                      </span>
                    </div>
                    <p className="text-[var(--text-secondary)]">{sug.rationale}</p>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Supporting data: {sug.supporting_data.join(' | ')}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {sug.approval_status === 'pending_review' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => approveResource(sug.id, 'approved_suggestion')}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 font-medium"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Approve Suggestion</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => approveResource(sug.id, 'declined')}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 py-1 hover:bg-[var(--bg-muted)]"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Decline</span>
                        </button>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 py-1 font-medium capitalize">
                        <ShieldAlert className="h-3.5 w-3.5 text-blue-400" />
                        {sug.approval_status.replace(/_/g, ' ')}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
