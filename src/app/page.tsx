'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  MessageSquare,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCrisis } from '@/components/providers/crisis-provider';
import { PriorityBadge, ProcessingStatusBadge, VerificationBadge } from '@/components/ui/badges';
import { IncidentReviewDrawer } from '@/components/incidents/review-drawer';
import { DailyResolutionTracker } from '@/components/dashboard/daily-resolution-tracker';
import { VoiceInput } from '@/components/incidents/voice-input';
import { formatRelativeTime } from '@/lib/utils';
import type { IncidentRecord } from '@/types/crisis';

export default function CommandCenterPage() {
  const { t, incidents, events, verificationDiffs, submitReport, settings } = useCrisis();
  const [selected, setSelected] = useState<IncidentRecord | null>(null);
  const [quickMsg, setQuickMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitNote, setSubmitNote] = useState<string | null>(null);

  const total = incidents.length;
  const critical = incidents.filter((i) => i.priority === 'critical' && i.resolution_status !== 'rejected').length;
  const high = incidents.filter((i) => i.priority === 'high' && i.resolution_status !== 'rejected').length;
  const needsVerification = incidents.filter((i) => i.verification_status === 'needs_verification').length;
  const verified = incidents.filter(
    (i) => i.verification_status === 'operator_verified' || i.verification_status === 'edited_and_verified'
  ).length;
  const resolved = incidents.filter((i) => i.resolution_status === 'resolved').length;
  const citizenSmsIncidents = incidents.filter((i) => i.source_channel === 'citizen_sms');

  const priorityCounts = [
    { name: 'Critical', count: critical, color: '#ef4444' },
    { name: 'High', count: high, color: '#f59e0b' },
    { name: 'Medium', count: incidents.filter((i) => i.priority === 'medium').length, color: '#10b981' },
    { name: 'Low', count: incidents.filter((i) => i.priority === 'low').length, color: '#64748b' },
  ];

  const categoryMap = new Map<string, number>();
  const langMap = new Map<string, number>();
  for (const inc of incidents) {
    categoryMap.set(inc.incident_type, (categoryMap.get(inc.incident_type) || 0) + 1);
    langMap.set(inc.language, (langMap.get(inc.language) || 0) + 1);
  }
  const categoryData = Array.from(categoryMap.entries()).map(([name, count]) => ({ name, count }));
  const langData = Array.from(langMap.entries()).map(([name, count]) => ({ name, count }));

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quickMsg.trim().length < 3) return;
    setSubmitting(true);
    setSubmitNote(null);
    const res = await submitReport({ message: quickMsg.trim(), source_channel: 'web_intake' });
    setSubmitting(false);
    if (res.ok) {
      setQuickMsg('');
      setSubmitNote('Report processed and added to triage queue.');
    } else {
      setSubmitNote(res.error || 'Failed to submit report.');
    }
  };

  const metricCards = [
    { label: t.metrics.totalReports, value: total, icon: FileText, tone: 'text-emerald-400' },
    { label: t.metrics.criticalIncidents, value: critical, icon: AlertOctagon, tone: 'text-red-400' },
    { label: t.metrics.highPriority, value: high, icon: AlertTriangle, tone: 'text-amber-400' },
    { label: t.metrics.needsVerification, value: needsVerification, icon: ShieldAlert, tone: 'text-amber-400' },
    { label: t.metrics.verifiedIncidents, value: verified, icon: CheckCircle2, tone: 'text-emerald-400' },
    { label: t.metrics.resolvedIncidents, value: resolved, icon: Clock, tone: 'text-[var(--text-muted)]' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t.nav.commandCenter}</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">{t.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/citizen"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] px-4 py-2 text-xs font-medium shadow-sm transition-colors"
          >
            <span>Open Citizen SMS App</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/simulation"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] px-4 py-2 text-xs font-medium shadow-sm transition-colors"
          >
            <span>Open Simulation Lab</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/incidents"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#334DAF] hover:bg-[#7096D1] text-[#F9FBFF] px-4 py-2 text-xs font-medium shadow-sm transition-colors"
          >
            <span>Open Priority Queue</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Top 6 Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl bg-[var(--bg-surface)] p-4 shadow-sm flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[var(--text-secondary)] leading-tight">
                  {card.label}
                </span>
                <Icon className={`h-4 w-4 shrink-0 ${card.tone}`} aria-hidden="true" />
              </div>
              <div className="text-2xl font-semibold tabular-nums">{card.value}</div>
            </div>
          );
        })}
      </div>

      {/* Quick Intake Bar */}
      <section className="rounded-2xl bg-[var(--bg-surface)] p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Incoming Citizen Report Intake</h2>
          <VoiceInput onTranscriptReady={(text) => setQuickMsg(text)} />
        </div>
        <form onSubmit={handleQuickSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={quickMsg}
            onChange={(e) => setQuickMsg(e.target.value)}
            placeholder="Paste or dictate citizen emergency message (English, Hindi, Bengali, Hinglish, Banglish)..."
            className="flex-1 rounded-full bg-[var(--bg-elevated)] px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={submitting || quickMsg.trim().length < 3}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#334DAF] hover:bg-[#7096D1] disabled:opacity-50 text-[#F9FBFF] px-5 py-2.5 text-sm font-medium shrink-0 shadow-sm"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{submitting ? 'Processing...' : t.actions.submitReport}</span>
          </button>
        </form>
        {submitNote && <p className="text-xs text-[var(--text-secondary)]">{submitNote}</p>}
      </section>

      {/* Dedicated Citizen SMS Portal Section */}
      <section className="rounded-2xl bg-[var(--bg-surface)] p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[var(--accent-link)]" />
            <h2 className="text-sm font-semibold">
              Dedicated Citizen Emergency SMS Feed ({citizenSmsIncidents.length})
            </h2>
          </div>
          <Link
            href="/citizen"
            target="_blank"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-link)] hover:underline"
          >
            <span>Launch Citizen SMS Portal</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>

        {citizenSmsIncidents.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-elevated)] p-6 text-center text-xs text-[var(--text-muted)]">
            No live Citizen SMS reports yet. Open the Citizen SMS App in another tab to send a distress message and watch it appear here automatically.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {citizenSmsIncidents.slice(0, 4).map((inc) => (
              <div
                key={inc.id}
                onClick={() => setSelected(inc)}
                className="rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] p-4 cursor-pointer transition-colors space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold">{inc.incident_code}</span>
                    <PriorityBadge priority={inc.priority} />
                    <VerificationBadge status={inc.verification_status} />
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {formatRelativeTime(inc.created_at)}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-primary)] line-clamp-2">
                  {settings?.pii_masking_enabled ? inc.masked_message : inc.original_message}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Dedicated Daily Help & Resolution Tracker */}
      <DailyResolutionTracker incidents={incidents} onSelectIncident={(inc) => setSelected(inc)} />

      {/* Main Grid: Live Feed + Priority Overview */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* A. Live Incident Feed */}
        <section className="xl:col-span-2 rounded-2xl bg-[var(--bg-surface)] p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Live Incident Feed</h2>
            <Link href="/incidents" className="text-xs font-medium text-[var(--accent-link)] hover:underline">
              View full queue
            </Link>
          </div>

          {incidents.length === 0 ? (
            <div className="rounded-2xl bg-[var(--bg-elevated)] p-8 text-center text-xs text-[var(--text-muted)]">
              No operational reports ingested yet. Submit a citizen message above or run a synthetic scenario in the Simulation Lab.
            </div>
          ) : (
            <div className="space-y-2.5">
              {incidents.slice(0, 6).map((inc) => (
                <div
                  key={inc.id}
                  onClick={() => setSelected(inc)}
                  className="rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] p-4 cursor-pointer transition-colors space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold">{inc.incident_code}</span>
                      <PriorityBadge priority={inc.priority} />
                      <VerificationBadge status={inc.verification_status} />
                      <ProcessingStatusBadge status={inc.processing_status} />
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {formatRelativeTime(inc.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-primary)] line-clamp-2">
                    {settings?.pii_masking_enabled ? inc.masked_message : inc.original_message}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
                    <span>Language: {inc.language}</span>
                    <span>Category: {inc.incident_type}</span>
                    <span>Location: {inc.location.normalized_text || inc.location.raw_text || 'Missing'}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* B. Priority Overview + C. Timeline */}
        <div className="space-y-5">
          <section className="rounded-2xl bg-[var(--bg-surface)] p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-semibold">Priority Overview</h2>
            <div className="space-y-2.5">
              {priorityCounts.map((p) => {
                const pct = total > 0 ? Math.round((p.count / total) * 100) : 0;
                return (
                  <div key={p.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[var(--text-secondary)]">{p.name}</span>
                      <span className="font-mono font-medium">{p.count}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--bg-muted)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: p.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl bg-[var(--bg-surface)] p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-semibold">Incident Activity Timeline</h2>
            {events.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No incident events recorded yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {events.slice(0, 8).map((ev) => (
                  <div key={ev.id} className="border-l-2 border-emerald-500/40 pl-3 py-0.5 text-xs">
                    <div className="text-[var(--text-primary)]">{ev.summary}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {ev.actor_label} • {formatRelativeTime(ev.created_at)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* D. Operational Intelligence & E. Latest Operator Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-[var(--bg-surface)] p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-semibold">Operational Intelligence (Stored Records)</h2>
          {incidents.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-8 text-center">
              Charts populate automatically once operational reports are ingested.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-52">
              <div className="h-full">
                <div className="text-[11px] text-[var(--text-muted)] mb-1">Category Distribution</div>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={categoryData}>
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} width={24} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#334DAF" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="h-full">
                <div className="text-[11px] text-[var(--text-muted)] mb-1">Language Distribution</div>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={langData}>
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} width={24} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                      {langData.map((_, idx) => (
                        <Cell key={idx} fill="#7096D1" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-[var(--bg-surface)] p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Latest Operator Actions</h2>
            <Link href="/activity" className="text-xs font-medium text-[var(--accent-link)] hover:underline">
              Full audit trail
            </Link>
          </div>
          {verificationDiffs.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-8 text-center">
              No operator confirmations, edits, or rejections recorded yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-52 overflow-y-auto">
              {verificationDiffs.slice(0, 6).map((diff) => (
                <div
                  key={diff.id}
                  className="rounded-xl bg-[var(--bg-elevated)] p-3 text-xs flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-semibold uppercase">{diff.action_type}</span>{' '}
                    <span className="text-[var(--text-secondary)]">by {diff.operator_label}</span>
                    {diff.notes && <div className="text-[11px] text-[var(--text-muted)] truncate">{diff.notes}</div>}
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                    {formatRelativeTime(diff.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <IncidentReviewDrawer incident={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
