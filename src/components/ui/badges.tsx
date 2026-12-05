'use client';

import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type {
  HumanVerificationStatus,
  LocationVerificationStatus,
  PriorityLevel,
  ProcessingStatus,
} from '@/types/crisis';

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  const styles: Record<PriorityLevel, { cls: string; Icon: React.ElementType; label: string }> = {
    critical: {
      cls: 'bg-red-500/15 text-[var(--status-red)] font-semibold',
      Icon: AlertOctagon,
      label: 'CRITICAL',
    },
    high: {
      cls: 'bg-amber-500/15 text-[var(--status-amber)] font-semibold',
      Icon: AlertTriangle,
      label: 'HIGH',
    },
    medium: {
      cls: 'bg-emerald-500/15 text-[var(--status-emerald)] font-medium',
      Icon: Info,
      label: 'MEDIUM',
    },
    low: {
      cls: 'bg-slate-500/15 text-[var(--status-slate)] font-medium',
      Icon: Clock,
      label: 'LOW',
    },
  };

  const { cls, Icon, label } = styles[priority];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] tracking-wide uppercase whitespace-nowrap',
        cls
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function VerificationBadge({ status }: { status: HumanVerificationStatus }) {
  const map: Record<HumanVerificationStatus, { cls: string; Icon: React.ElementType; label: string }> = {
    needs_verification: {
      cls: 'bg-amber-500/15 text-[var(--status-amber)]',
      Icon: ShieldAlert,
      label: 'Needs Review',
    },
    operator_verified: {
      cls: 'bg-emerald-500/15 text-[var(--status-emerald)]',
      Icon: CheckCircle2,
      label: 'Verified',
    },
    edited_and_verified: {
      cls: 'bg-emerald-500/15 text-[var(--status-emerald)]',
      Icon: CheckCircle2,
      label: 'Edited & Verified',
    },
    rejected: {
      cls: 'bg-red-500/15 text-[var(--status-red)]',
      Icon: XCircle,
      label: 'Rejected',
    },
  };

  const { cls, Icon, label } = map[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
        cls
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function LocationStatusBadge({ status }: { status: LocationVerificationStatus }) {
  const map: Record<LocationVerificationStatus, { cls: string; label: string }> = {
    missing: {
      cls: 'bg-[var(--bg-muted)] text-[var(--text-muted)]',
      label: 'Location Missing',
    },
    extracted: {
      cls: 'bg-amber-500/15 text-[var(--status-amber)]',
      label: 'AI Extracted (Unverified)',
    },
    device_gps: {
      cls: 'bg-red-500/15 text-[var(--status-red)] font-semibold',
      label: 'Live Device GPS',
    },
    operator_verified: {
      cls: 'bg-emerald-500/15 text-[var(--status-emerald)]',
      label: 'Operator Verified Pin',
    },
  };
  const { cls, label } = map[status];
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap', cls)}>
      {label}
    </span>
  );
}

export function ProcessingStatusBadge({ status }: { status: ProcessingStatus }) {
  const labels: Record<ProcessingStatus, string> = {
    ai_processed: 'AI Processed',
    awaiting_ai: 'Awaiting AI',
    ai_failed: 'AI Failed (Manual Queue)',
    manually_reviewed: 'Manually Reviewed',
    manually_entered: 'Manually Entered',
  };
  const isErr = status === 'ai_failed';
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
        isErr
          ? 'bg-red-500/15 text-[var(--status-red)]'
          : 'bg-[var(--bg-muted)] text-[var(--text-secondary)]'
      )}
    >
      {labels[status]}
    </span>
  );
}
