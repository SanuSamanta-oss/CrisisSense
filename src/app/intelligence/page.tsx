'use client';

import React, { useState } from 'react';
import { Cpu, ShieldCheck } from 'lucide-react';
import { PROMPT_REGISTRY } from '@/lib/ai/prompts';
import { useCrisis } from '@/components/providers/crisis-provider';

export default function AiIntelligencePage() {
  const { t, incidents, health } = useCrisis();
  const [expandedAgent, setExpandedAgent] = useState<string | null>('extractor');

  const auditedCount = incidents.filter((i) => i.audit_passed).length;
  const flaggedCount = incidents.filter((i) => i.audit_flags.length > 0).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t.nav.aiIntelligence}</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Five-stage modular triage pipeline, version-controlled prompt registry, and deterministic safety auditor.
        </p>
      </div>

      {/* Pipeline Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-1">
          <div className="text-xs text-[var(--text-muted)]">Active Gemini Model</div>
          <div className="text-sm font-mono font-semibold">{health?.ai.model || 'gemini-2.5-flash'}</div>
          <div className="text-[11px] text-[var(--text-secondary)]">
            Server Credentials: {health?.ai.configured ? 'Configured' : 'Not Configured'}
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-1">
          <div className="text-xs text-[var(--text-muted)]">Auditor Pass Rate</div>
          <div className="text-sm font-semibold">
            {incidents.length === 0 ? 'No operational reports yet' : `${auditedCount} / ${incidents.length} passed`}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)]">Flagged for review: {flaggedCount}</div>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-1">
          <div className="text-xs text-[var(--text-muted)]">Circuit Breaker</div>
          <div className="text-sm font-semibold uppercase">{health?.ai.circuit_state || 'closed'}</div>
          <div className="text-[11px] text-[var(--text-secondary)]">
            Last error: {health?.ai.last_error || 'None'}
          </div>
        </div>
      </div>

      {/* Prompt Registry */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Cpu className="h-4 w-4 text-blue-400" />
          <span>Versioned Prompt & Agent Registry</span>
        </div>

        <div className="space-y-2.5">
          {PROMPT_REGISTRY.map((entry) => {
            const isOpen = expandedAgent === entry.agent_name;
            return (
              <div
                key={entry.agent_name}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-semibold uppercase tracking-wide">{entry.agent_name}</span>
                    <span className="rounded bg-blue-500/15 text-blue-400 border border-blue-500/30 px-2 py-0.5 text-[11px] font-mono">
                      {entry.prompt_version}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      Schema v{entry.expected_schema_version}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Active
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedAgent(isOpen ? null : entry.agent_name)}
                      className="text-xs text-blue-400 hover:underline"
                    >
                      {isOpen ? 'Hide Prompt' : 'Inspect Prompt'}
                    </button>
                  </div>
                </div>
                {isOpen && (
                  <pre className="rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 text-[11px] font-mono whitespace-pre-wrap text-[var(--text-secondary)]">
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
