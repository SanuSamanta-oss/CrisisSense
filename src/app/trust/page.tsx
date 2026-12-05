'use client';

import React, { useState } from 'react';
import { PlayCircle, ShieldCheck } from 'lucide-react';
import { useCrisis } from '@/components/providers/crisis-provider';

export default function TrustReliabilityPage() {
  const { evaluationRuns, runEvaluation, t } = useCrisis();
  const [running, setRunning] = useState(false);

  const latest = evaluationRuns[0] || null;

  const handleRun = async () => {
    setRunning(true);
    await runEvaluation();
    setRunning(false);
  };

  const metricRows = latest
    ? [
        { name: 'Language Identification Accuracy', value: `${(latest.metrics.language_accuracy * 100).toFixed(1)}%`, formula: 'Correct language / N' },
        { name: 'Incident Category Accuracy', value: `${(latest.metrics.category_accuracy * 100).toFixed(1)}%`, formula: 'Correct category / N' },
        { name: 'People-Count Exact-Match Accuracy', value: `${(latest.metrics.people_count_exact_match * 100).toFixed(1)}%`, formula: 'Exact trapped count match (incl. null) / N' },
        { name: 'Injury Extraction Precision', value: `${(latest.metrics.injury_precision * 100).toFixed(1)}%`, formula: 'TP / (TP + FP)' },
        { name: 'Injury Extraction Recall', value: `${(latest.metrics.injury_recall * 100).toFixed(1)}%`, formula: 'TP / (TP + FN)' },
        { name: 'Location Extraction Accuracy', value: `${(latest.metrics.location_accuracy * 100).toFixed(1)}%`, formula: 'Correct location presence / N' },
        { name: 'Urgency Classification Accuracy', value: `${(latest.metrics.urgency_accuracy * 100).toFixed(1)}%`, formula: 'Correct priority level / N' },
        { name: 'Critical False-Positive Rate', value: `${(latest.metrics.critical_false_positive_rate * 100).toFixed(1)}%`, formula: 'False critical / Non-critical cases' },
        { name: 'Duplicate Merge Precision', value: `${(latest.metrics.duplicate_merge_precision * 100).toFixed(1)}%`, formula: 'Valid location-backed merges / Total merges' },
        { name: 'Schema Validation Success Rate', value: `${(latest.metrics.schema_validation_rate * 100).toFixed(1)}%`, formula: 'Zod-valid outputs / N' },
        { name: 'Unsupported-Fact / Hallucination Rate', value: `${(latest.metrics.hallucination_rate * 100).toFixed(1)}%`, formula: 'Untraced evidence outputs / N' },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t.nav.trustReliability}</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Empirical evaluation against a labelled multilingual test dataset. Never displays fabricated metrics.
          </p>
        </div>
        <button
          type="button"
          disabled={running}
          onClick={handleRun}
          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-4 py-2 text-xs font-medium shadow-sm"
        >
          <PlayCircle className="h-4 w-4" />
          <span>{running ? 'Evaluating...' : t.actions.runEvaluation}</span>
        </button>
      </div>

      {!latest ? (
        <div className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-2">
          <ShieldCheck className="h-8 w-8 text-[var(--text-muted)] mx-auto" />
          <div className="text-sm font-semibold">Not evaluated yet</div>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            No labelled test set has been executed in this session. Click &quot;{t.actions.runEvaluation}&quot; to compute real precision, recall, confusion matrix, and failure cases.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <div className="text-[var(--text-muted)]">Dataset Version</div>
              <div className="font-mono font-semibold mt-1">{latest.dataset_version}</div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <div className="text-[var(--text-muted)]">Sample Size</div>
              <div className="font-semibold mt-1">{latest.dataset_size} labelled reports</div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <div className="text-[var(--text-muted)]">Evaluated Engine</div>
              <div className="font-mono font-semibold mt-1">{latest.model_identifier}</div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <div className="text-[var(--text-muted)]">Last Evaluation</div>
              <div className="font-semibold mt-1">{new Date(latest.executed_at).toLocaleString()}</div>
            </div>
          </div>

          <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
            <h2 className="text-sm font-semibold">Evaluation Metrics & Mathematical Definitions</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                    <th className="py-2 pr-4">Metric</th>
                    <th className="py-2 pr-4">Result</th>
                    <th className="py-2">Mathematical Definition</th>
                  </tr>
                </thead>
                <tbody>
                  {metricRows.map((row) => (
                    <tr key={row.name} className="border-b border-[var(--border-subtle)]/60">
                      <td className="py-2 pr-4 font-medium">{row.name}</td>
                      <td className="py-2 pr-4 font-mono font-semibold text-emerald-400">{row.value}</td>
                      <td className="py-2 text-[var(--text-secondary)]">{row.formula}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <h2 className="text-sm font-semibold">Urgency Confusion Matrix (Expected vs Predicted)</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-center border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                      <th className="py-2 text-left">Expected \ Pred</th>
                      <th className="py-2">Critical</th>
                      <th className="py-2">High</th>
                      <th className="py-2">Medium</th>
                      <th className="py-2">Low</th>
                    </tr>
                  </thead>
                  <tbody>
                    {['critical', 'high', 'medium', 'low'].map((exp) => (
                      <tr key={exp} className="border-b border-[var(--border-subtle)]/60">
                        <td className="py-2 text-left font-medium capitalize">{exp}</td>
                        {['critical', 'high', 'medium', 'low'].map((pred) => (
                          <td key={pred} className="py-2 font-mono">
                            {latest.confusion_matrix[exp]?.[pred] ?? 0}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <h2 className="text-sm font-semibold">Example Failure Cases ({latest.failure_cases.length})</h2>
              {latest.failure_cases.length === 0 ? (
                <p className="text-xs text-emerald-400">All urgency predictions matched ground truth in this run.</p>
              ) : (
                <div className="space-y-2">
                  {latest.failure_cases.map((fc) => (
                    <div
                      key={fc.id}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-xs space-y-1"
                    >
                      <div className="font-mono text-[11px]">
                        {fc.id} — Expected: <strong>{fc.expected_urgency}</strong>, Predicted:{' '}
                        <strong className="text-amber-400">{fc.predicted_urgency}</strong>
                      </div>
                      <p className="text-[var(--text-primary)]">{fc.message}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">{fc.reason}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
