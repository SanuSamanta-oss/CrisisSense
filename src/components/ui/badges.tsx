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
      cls: 'bg-red-500/15 text-red-400 border-red-500/40 font-semibold',
      Icon: AlertOctagon,
      label: 'CRITICAL',
    },
    high: {
      cls: 'bg-amber-500/15 text-amber-400 border-amber-500/40 font-semibold',
      Icon: AlertTriangle,
      label: 'HIGH',
    },
    medium: {
      cls: 'bg-blue-500/15 text-blue-400 border-blue-500/35 font-medium',
      Icon: Info,
      label: 'MEDIUM',
    },
    low: {
      cls: 'bg-slate-500/15 text-slate-400 border-slate-500/30 font-medium',
      Icon: Clock,
      label: 'LOW',
    },
  };

  const { cls, Icon, label } = styles[priority];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] tracking-wide uppercase whitespace-nowrap',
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
      cls: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
      Icon: ShieldAlert,
      label: 'Needs Review',
    },
    operator_verified: {
      cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35',
      Icon: CheckCircle2,
      label: 'Verified',
    },
    edited_and_verified: {
      cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35',
      Icon: CheckCircle2,
      label: 'Edited & Verified',
    },
    rejected: {
      cls: 'bg-red-500/10 text-red-400 border-red-500/30',
      Icon: XCircle,
      label: 'Rejected',
    },
  };

  const { cls, Icon, label } = map[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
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
      cls: 'bg-slate-500/10 text-[var(--text-muted)] border-[var(--border-subtle)]',
      label: 'Location Missing',
    },
    extracted: {
      cls: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
      label: 'AI Extracted (Unverified)',
    },
    operator_verified: {
      cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35',
      label: 'Operator Verified Pin',
    },
  };
  const { cls, label } = map[status];
  return (
    <span className={cn('inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap', cls)}>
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
        'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
        isErr
          ? 'bg-red-500/10 text-red-400 border-red-500/30'
          : 'bg-[var(--bg-muted)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
      )}
    >
      {labels[status]}
    </span>
  );
}
