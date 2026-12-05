'use client';

import React from 'react';
import { Activity, Shield } from 'lucide-react';
import { useCrisis } from '@/components/providers/crisis-provider';
import { DailyResolutionTracker } from '@/components/dashboard/daily-resolution-tracker';
import { formatRelativeTime } from '@/lib/utils';

export default function OperatorActivityPage() {
  const { incidents, verificationDiffs, auditLogs, t } = useCrisis();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t.nav.operatorActivity}</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Immutable audit trail of operator confirmations, field corrections, rejections, merges, and system configuration changes.
        </p>
      </div>

      <DailyResolutionTracker incidents={incidents} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Activity className="h-4 w-4 text-blue-400" />
            <span>Verification & Edit History ({verificationDiffs.length})</span>
          </div>
          {verificationDiffs.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">No verification actions recorded yet.</p>
          ) : (
            <div className="space-y-2.5 max-h-[500px] overflow-y-auto">
              {verificationDiffs.map((diff) => (
                <div
                  key={diff.id}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold uppercase">{diff.action_type}</span>
                    <span className="text-[var(--text-muted)]">{formatRelativeTime(diff.created_at)}</span>
                  </div>
                  <div className="text-[var(--text-secondary)]">Operator: {diff.operator_label}</div>
                  {diff.notes && <div className="text-[var(--text-primary)]">Notes: {diff.notes}</div>}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Shield className="h-4 w-4 text-emerald-400" />
            <span>Security & System Audit Logs ({auditLogs.length})</span>
          </div>
          <div className="space-y-2 max-h-[500px] overflow-y-auto">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-blue-400">{log.action}</span>
                  <span className="text-[var(--text-muted)]">{formatRelativeTime(log.created_at)}</span>
                </div>
                <div className="text-[var(--text-secondary)]">{log.details}</div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  Actor: {log.actor_label} • Target: {log.target_type} ({log.target_id})
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
