'use client';

import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Cpu,
  Send,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { PROMPT_REGISTRY } from '@/lib/ai/prompts';
import { useCrisis } from '@/components/providers/crisis-provider';
import { PriorityBadge, ProcessingStatusBadge, VerificationBadge } from '@/components/ui/badges';
import { formatRelativeTime } from '@/lib/utils';

export default function AiIntelligencePage() {
  const { t, incidents, duplicateCandidates, resourceSuggestions, health, submitReport, settings } = useCrisis();
  const [expandedAgent, setExpandedAgent] = useState<string | null>('extractor');
  const [testMsg, setTestMsg] = useState('');
  const [testing, setTesting] = useState(false);
  const [testFeedback, setTestFeedback] = useState<string | null>(null);

  const auditedCount = incidents.filter((i) => i.audit_passed).length;
  const flaggedCount = incidents.filter((i) => i.audit_flags.length > 0).length;
  const aiProcessedCount = incidents.filter((i) => i.processing_status === 'ai_processed').length;

  const handleLiveVerifyTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (testMsg.trim().length < 3) return;
    setTesting(true);
    setTestFeedback(null);
    const res = await submitReport({ message: testMsg.trim(), source_channel: 'web_intake' });
    setTesting(false);
    if (res.ok) {
      setTestMsg('');
      setTestFeedback('Message verified through 5-stage AI pipeline and added to Live Verification Feed below.');
    } else {
      setTestFeedback(res.error || 'Verification failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t.nav.aiIntelligence}</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Live 5-stage AI verification pipeline inspecting every incoming citizen message for language, urgency, evidence, and prompt-injection safety.
        </p>
      </div>

      {/* Live Pipeline Health & Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[var(--bg-surface)] p-4 shadow-sm space-y-1">
          <div className="text-xs text-[var(--text-muted)]">Active Gemini Model</div>
          <div className="text-sm font-mono font-semibold">{health?.ai.model || 'gemini-2.5-flash'}</div>
          <div className="text-[11px] text-[var(--text-secondary)]">
            Server Credentials: {health?.ai.configured ? 'Configured' : 'Not Configured'} • AI Processed: {aiProcessedCount}
          </div>
        </div>
        <div className="rounded-2xl bg-[var(--bg-surface)] p-4 shadow-sm space-y-1">
          <div className="text-xs text-[var(--text-muted)]">Auditor Pass Rate</div>
          <div className="text-sm font-semibold">
            {incidents.length === 0 ? 'Waiting for incoming reports' : `${auditedCount} / ${incidents.length} passed`}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)]">Flagged for human review: {flaggedCount}</div>
        </div>
        <div className="rounded-2xl bg-[var(--bg-surface)] p-4 shadow-sm space-y-1">
          <div className="text-xs text-[var(--text-muted)]">Circuit Breaker</div>
          <div className="text-sm font-semibold uppercase">{health?.ai.circuit_state || 'closed'}</div>
          <div className="text-[11px] text-[var(--text-secondary)]">
            Last error: {health?.ai.last_error || 'None'}
          </div>
        </div>
      </div>

      {/* Live AI Verification Tester */}
      <section className="rounded-2xl bg-[var(--bg-surface)] p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Bot className="h-4 w-4 text-[var(--accent-link)]" />
          <span>Verify Incoming Message Through 5-Stage AI Pipeline</span>
        </div>
        <form onSubmit={handleLiveVerifyTest} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={testMsg}
            onChange={(e) => setTestMsg(e.target.value)}
            placeholder="Enter a citizen emergency message (any language) to run live Gemini extraction + 5-stage audit..."
            className="flex-1 rounded-full bg-[var(--bg-elevated)] px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={testing || testMsg.trim().length < 3}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#334DAF] hover:bg-[#7096D1] disabled:opacity-50 text-[#F9FBFF] px-5 py-2.5 text-xs font-medium shrink-0 shadow-sm"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{testing ? 'Verifying with AI...' : 'Run AI Verification'}</span>
          </button>
        </form>
        {testFeedback && <p className="text-xs text-[var(--text-secondary)]">{testFeedback}</p>}
      </section>

      {/* Live Incoming Message Verification Feed */}
      <section className="rounded-2xl bg-[var(--bg-surface)] p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Activity className="h-4 w-4 text-[var(--accent-link)]" />
            <span>Live AI Message Verification Feed ({incidents.length})</span>
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">Auto-updates every 5s</span>
        </div>

        {incidents.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-elevated)] p-8 text-center text-xs text-[var(--text-muted)]">
            No incoming user messages yet. Send a message above or from the Citizen SMS App to watch all 5 AI verification stages execute live.
          </div>
        ) : (
          <div className="space-y-3">
            {incidents.slice(0, 10).map((inc) => {
              const dupCount = duplicateCandidates.filter((d) => d.source_incident_id === inc.id).length;
              const resCount = resourceSuggestions.filter((r) => r.incident_id === inc.id).length;
              return (
                <div
                  key={inc.id}
                  className="rounded-2xl bg-[var(--bg-elevated)] p-4 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold">{inc.incident_code}</span>
                      <PriorityBadge priority={inc.priority} />
                      <ProcessingStatusBadge status={inc.processing_status} />
                      <VerificationBadge status={inc.verification_status} />
                      <span className="rounded-full bg-[var(--bg-muted)] px-2.5 py-0.5 text-[10px] font-medium uppercase">
                        {inc.source_channel.replace('_', ' ')}
                      </span>
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {formatRelativeTime(inc.created_at)}
                    </span>
                  </div>

                  <p className="text-[var(--text-primary)] leading-relaxed">
                    {settings?.pii_masking_enabled ? inc.masked_message : inc.original_message}
                  </p>

                  {/* 5-Stage Verification Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 pt-1">
                    <div className="rounded-xl bg-[var(--bg-surface)] p-2.5 space-y-0.5">
                      <div className="text-[10px] uppercase text-[var(--text-muted)]">1. Extractor</div>
                      <div className="font-medium capitalize">{inc.language} • {inc.incident_type}</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        Conf: {(inc.confidence.overall * 100).toFixed(0)}%
                      </div>
                    </div>

                    <div className="rounded-xl bg-[var(--bg-surface)] p-2.5 space-y-0.5">
                      <div className="text-[10px] uppercase text-[var(--text-muted)]">2. Prioritizer</div>
                      <div className="font-medium capitalize">{inc.priority} ({inc.priority_score}/100)</div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate" title={inc.priority_explanation}>
                        {inc.priority_explanation}
                      </div>
                    </div>

                    <div className="rounded-xl bg-[var(--bg-surface)] p-2.5 space-y-0.5">
                      <div className="text-[10px] uppercase text-[var(--text-muted)]">3. Deduplicator</div>
                      <div className="font-medium">
                        {dupCount > 0 ? `${dupCount} candidate(s)` : 'Unique report'}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">Location safety gate active</div>
                    </div>

                    <div className="rounded-xl bg-[var(--bg-surface)] p-2.5 space-y-0.5">
                      <div className="text-[10px] uppercase text-[var(--text-muted)]">4. Resource Plan</div>
                      <div className="font-medium">{resCount} suggestion(s)</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">Advisory only</div>
                    </div>

                    <div className="rounded-xl bg-[var(--bg-surface)] p-2.5 space-y-0.5">
                      <div className="text-[10px] uppercase text-[var(--text-muted)]">5. Safety Auditor</div>
                      <div className="font-medium flex items-center gap-1">
                        {inc.audit_passed ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                            <span>Passed</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                            <span>Flagged ({inc.audit_flags.length})</span>
                          </>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        {inc.audit_flags[0]?.code || 'Evidence verified'}
                      </div>
                    </div>
                  </div>

                  {inc.audit_flags.length > 0 && (
                    <div className="rounded-xl bg-amber-500/15 px-3 py-2 flex items-start gap-2 text-[11px] text-[var(--text-secondary)]">
                      <ShieldAlert className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        {inc.audit_flags.map((f) => `${f.code}: ${f.message}`).join(' | ')}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Prompt Registry */}
      <section className="rounded-2xl bg-[var(--bg-surface)] p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Cpu className="h-4 w-4 text-[var(--accent-link)]" />
          <span>Versioned Prompt & Agent Registry</span>
        </div>

        <div className="space-y-2.5">
          {PROMPT_REGISTRY.map((entry) => {
            const isOpen = expandedAgent === entry.agent_name;
            return (
              <div
                key={entry.agent_name}
                className="rounded-2xl bg-[var(--bg-elevated)] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-semibold uppercase tracking-wide">{entry.agent_name}</span>
                    <span className="rounded-full bg-[#334DAF] text-[#F9FBFF] px-2.5 py-0.5 text-[11px] font-mono shadow-sm">
                      {entry.prompt_version}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      Schema v{entry.expected_schema_version}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Active
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedAgent(isOpen ? null : entry.agent_name)}
                      className="text-xs font-medium text-[var(--accent-link)] hover:underline"
                    >
                      {isOpen ? 'Hide Prompt' : 'Inspect Prompt'}
                    </button>
                  </div>
                </div>
                {isOpen && (
                  <pre className="rounded-xl bg-[var(--bg-surface)] p-3.5 text-[11px] font-mono whitespace-pre-wrap text-[var(--text-secondary)]">
                    {entry.prompt_content}
                  </pre>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
