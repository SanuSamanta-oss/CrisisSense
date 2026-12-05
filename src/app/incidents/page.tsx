'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { GitMerge, Plus, Search, Upload } from 'lucide-react';
import { useCrisis } from '@/components/providers/crisis-provider';
import {
  LocationStatusBadge,
  PriorityBadge,
  ProcessingStatusBadge,
  VerificationBadge,
} from '@/components/ui/badges';
import { IncidentReviewDrawer } from '@/components/incidents/review-drawer';
import { VoiceInput } from '@/components/incidents/voice-input';
import { cn, formatRelativeTime } from '@/lib/utils';
import type { IncidentCategory, IncidentRecord, PriorityLevel } from '@/types/crisis';

export default function LiveIncidentsPage() {
  const {
    incidents,
    duplicateCandidates,
    submitReport,
    submitBulk,
    handleDuplicate,
    settings,
    t,
  } = useCrisis();

  const [selected, setSelected] = useState<IncidentRecord | null>(null);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [verificationFilter, setVerificationFilter] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [suspiciousOnly, setSuspiciousOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'priority' | 'newest'>('priority');

  // Intake modes
  const [intakeTab, setIntakeTab] = useState<'single' | 'bulk' | 'manual'>('single');
  const [singleMsg, setSingleMsg] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [manualPriority, setManualPriority] = useState<PriorityLevel>('high');
  const [manualCategory, setManualCategory] = useState<IncidentCategory>('rescue');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents
      .filter((inc) => {
        if (priorityFilter !== 'all' && inc.priority !== priorityFilter) return false;
        if (categoryFilter !== 'all' && inc.incident_type !== categoryFilter) return false;
        if (languageFilter !== 'all' && inc.language !== languageFilter) return false;
        if (verificationFilter !== 'all' && inc.verification_status !== verificationFilter) return false;
        if (locationFilter !== 'all' && inc.location.verification_status !== locationFilter) return false;
        if (suspiciousOnly && !inc.suspicious) return false;
        if (
          q &&
          !inc.original_message.toLowerCase().includes(q) &&
          !inc.incident_code.toLowerCase().includes(q) &&
          !(inc.location.normalized_text || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priority') {
          if (b.priority_score !== a.priority_score) return b.priority_score - a.priority_score;
        }
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [
    incidents,
    search,
    priorityFilter,
    categoryFilter,
    languageFilter,
    verificationFilter,
    locationFilter,
    suspiciousOnly,
    sortBy,
  ]);

  const handleSingleOrManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (singleMsg.trim().length < 3) return;
    setBusy(true);
    setFeedback(null);
    const res = await submitReport({
      message: singleMsg.trim(),
      source_channel: intakeTab === 'manual' ? 'manual_entry' : 'web_intake',
      manual_priority: intakeTab === 'manual' ? manualPriority : undefined,
      manual_category: intakeTab === 'manual' ? manualCategory : undefined,
    });
    setBusy(false);
    if (res.ok) {
      setSingleMsg('');
      setFeedback('Report added to priority queue.');
    } else {
      setFeedback(res.error || 'Submission failed.');
    }
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = bulkText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length >= 3);
    if (lines.length === 0) return;
    setBusy(true);
    setFeedback(null);
    const res = await submitBulk(lines, false);
    setBusy(false);
    if (res.ok) {
      setBulkText('');
      setFeedback(`Imported ${res.count} reports into priority queue.`);
    } else {
      setFeedback(res.error || 'Bulk import failed.');
    }
  };

  const pendingDuplicates = duplicateCandidates.filter((d) => d.status === 'pending_review');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t.nav.liveIncidents}</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Explainable priority queue with human-in-the-loop verification and duplicate safety checks.
          </p>
        </div>
        <div className="text-xs text-[var(--text-muted)]">
          Showing {filtered.length} of {incidents.length} operational incidents
        </div>
      </div>

      {/* Intake Panel */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
            {(['single', 'bulk', 'manual'] as const).map((tab) => {
              const active = intakeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setIntakeTab(tab)}
                  className={cn(
                    'relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors z-10',
                    active ? 'text-blue-400' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="intake-tab-pill"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      className="absolute inset-0 rounded-md bg-blue-600/15 border border-blue-500/35 -z-10"
                    />
                  )}
                  {tab === 'single' ? 'Single Report' : tab === 'bulk' ? 'Bulk Import' : 'Manual Fallback Entry'}
                </button>
              );
            })}
          </div>
          {intakeTab !== 'bulk' && <VoiceInput onTranscriptReady={(text) => setSingleMsg(text)} />}
        </div>

        {intakeTab === 'bulk' ? (
          <form onSubmit={handleBulkSubmit} className="space-y-2">
            <textarea
              rows={3}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder="Paste one citizen message per line (up to 50 messages)..."
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{busy ? 'Importing...' : 'Process Bulk Messages'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleSingleOrManual} className="space-y-2.5">
            {intakeTab === 'manual' && (
              <div className="flex flex-wrap gap-2 text-xs">
                <select
                  aria-label="Manual priority"
                  value={manualPriority}
                  onChange={(e) => setManualPriority(e.target.value as PriorityLevel)}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
                >
                  <option value="critical">Manual Priority: Critical</option>
                  <option value="high">Manual Priority: High</option>
                  <option value="medium">Manual Priority: Medium</option>
                  <option value="low">Manual Priority: Low</option>
                </select>
                <select
                  aria-label="Manual category"
                  value={manualCategory}
                  onChange={(e) => setManualCategory(e.target.value as IncidentCategory)}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
                >
                  {['flood', 'cyclone', 'fire', 'earthquake', 'medical', 'rescue', 'infrastructure', 'other'].map((c) => (
                    <option key={c} value={c}>Category: {c}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={singleMsg}
                onChange={(e) => setSingleMsg(e.target.value)}
                placeholder="Enter citizen report message..."
                className="flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={busy || singleMsg.trim().length < 3}
                className="inline-flex items-center justify-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 text-xs font-medium disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{busy ? 'Submitting...' : t.actions.submitReport}</span>
              </button>
            </div>
          </form>
        )}

        {feedback && <p className="text-xs text-[var(--text-secondary)]">{feedback}</p>}
      </section>

      {/* Duplicate Candidates Review */}
      {pendingDuplicates.length > 0 && (
        <section className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
            <GitMerge className="h-4 w-4" />
            <span>Duplicate Candidates Requiring Human Review ({pendingDuplicates.length})</span>
          </div>
          <div className="space-y-2">
            {pendingDuplicates.map((dup) => (
              <div
                key={dup.id}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="font-medium">
                    Similarity {(dup.similarity_score * 100).toFixed(0)}% •{' '}
                    {dup.location_evidence_sufficient
                      ? 'Location evidence sufficient for merge'
                      : 'Insufficient location evidence — merge blocked by safety rule'}
                  </div>
                  <div className="text-[var(--text-secondary)]">{dup.rationale}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={!dup.location_evidence_sufficient}
                    onClick={() => handleDuplicate(dup.id, 'merge')}
                    className="rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white px-2.5 py-1 font-medium"
                  >
                    Merge
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(dup.id, 'dismiss')}
                    className="rounded-md border border-[var(--border-subtle)] px-2.5 py-1 hover:bg-[var(--bg-muted)]"
                  >
                    Keep Separate
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filters */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 flex flex-wrap items-center gap-2.5 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, message, or location..."
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-3 py-1.5"
          />
        </div>
        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
        >
          <option value="all">All Priorities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
        >
          <option value="all">All Categories</option>
          {['flood', 'cyclone', 'fire', 'earthquake', 'medical', 'rescue', 'infrastructure', 'other', 'unknown'].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          aria-label="Filter by language"
          value={languageFilter}
          onChange={(e) => setLanguageFilter(e.target.value)}
          className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
        >
          <option value="all">All Languages</option>
          {['english', 'hindi', 'bengali', 'romanized_bengali', 'romanized_hindi', 'mixed', 'unknown'].map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <select
          aria-label="Filter by verification"
          value={verificationFilter}
          onChange={(e) => setVerificationFilter(e.target.value)}
          className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
        >
          <option value="all">All Verification</option>
          <option value="needs_verification">Needs Review</option>
          <option value="operator_verified">Verified</option>
          <option value="edited_and_verified">Edited & Verified</option>
          <option value="rejected">Rejected</option>
        </select>
        <select
          aria-label="Filter by location status"
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
        >
          <option value="all">All Locations</option>
          <option value="operator_verified">Operator Verified</option>
          <option value="extracted">Extracted Only</option>
          <option value="missing">Missing</option>
        </select>
        <label className="inline-flex items-center gap-1.5 px-2 cursor-pointer">
          <input
            type="checkbox"
            checked={suspiciousOnly}
            onChange={(e) => setSuspiciousOnly(e.target.checked)}
          />
          <span>Suspicious</span>
        </label>
        <select
          aria-label="Sort order"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'priority' | 'newest')}
          className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
        >
          <option value="priority">Sort: Highest Priority</option>
          <option value="newest">Sort: Newest First</option>
        </select>
      </section>

      {/* Incident Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border-strong)] p-10 text-center text-xs text-[var(--text-muted)]">
          No incidents match the current filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((inc) => (
            <article
              key={inc.id}
              className={cn(
                'rounded-lg border bg-[var(--bg-surface)] p-4 space-y-3 transition-colors',
                inc.priority === 'critical'
                  ? 'border-l-4 border-l-red-500 border-[var(--border-strong)]'
                  : 'border-[var(--border-subtle)]'
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold">{inc.incident_code}</span>
                  <PriorityBadge priority={inc.priority} />
                  <span className="rounded bg-[var(--bg-muted)] px-2 py-0.5 text-[11px] font-medium capitalize">
                    {inc.incident_type}
                  </span>
                  <VerificationBadge status={inc.verification_status} />
                  <LocationStatusBadge status={inc.location.verification_status} />
                  <ProcessingStatusBadge status={inc.processing_status} />
                </div>
                <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
                  <span>Confidence: {(inc.confidence.overall * 100).toFixed(0)}%</span>
                  <span>{formatRelativeTime(inc.created_at)}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-1">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Original Citizen Message ({inc.language})
                  </div>
                  <p className="text-[var(--text-primary)] leading-relaxed">
                    {settings?.pii_masking_enabled ? inc.masked_message : inc.original_message}
                  </p>
                </div>
                <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-1.5">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Normalized Summary & Priority Explanation (Score {inc.priority_score})
                  </div>
                  <p className="text-[var(--text-secondary)]">{inc.priority_explanation}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                <div className="flex flex-wrap items-center gap-4 text-[var(--text-secondary)]">
                  <span>Affected: {inc.people_affected ?? 'Unknown'}</span>
                  <span>Trapped: {inc.people_trapped ?? 'Unknown'}</span>
                  <span>
                    Injuries: {inc.injuries.reported === null ? 'Unknown' : inc.injuries.reported ? inc.injuries.severity : 'None'}
                  </span>
                  <span>
                    Resources: {inc.resources_needed.length > 0 ? inc.resources_needed.join(', ') : 'None specified'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(inc)}
                  className="rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 text-xs font-medium"
                >
                  {t.actions.review}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <IncidentReviewDrawer incident={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
