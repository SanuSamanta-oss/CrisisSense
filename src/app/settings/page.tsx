'use client';

import React from 'react';
import { Download, Settings } from 'lucide-react';
import { useCrisis } from '@/components/providers/crisis-provider';

export default function ControlsSettingsPage() {
  const { settings, updateSettings, health, incidents, theme, toggleTheme, t } = useCrisis();

  if (!settings) {
    return <div className="text-xs text-[var(--text-muted)]">Loading settings...</div>;
  }

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(incidents, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `crisissense-incidents-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t.nav.controlsSettings}</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Configure AI processing, deterministic triage thresholds, appearance, and security controls.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportJson}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] px-3 py-1.5 text-xs font-medium"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export Operational JSON</span>
        </button>
      </div>

      {/* AI Configuration */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4 text-xs">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Settings className="h-4 w-4 text-blue-400" />
          <span>AI Configuration</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex items-center justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 cursor-pointer">
            <span>AI Processing Enabled</span>
            <input
              type="checkbox"
              checked={settings.ai_enabled}
              onChange={(e) => updateSettings({ ai_enabled: e.target.checked })}
            />
          </label>

          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">Gemini Model</span>
            <select
              value={settings.gemini_model}
              onChange={(e) => updateSettings({ gemini_model: e.target.value })}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"
            >
              <option value="gemini-2.5-flash">gemini-2.5-flash</option>
              <option value="gemini-2.5-pro">gemini-2.5-pro</option>
            </select>
          </label>
        </div>

        <div className="text-[11px] text-[var(--text-secondary)]">
          API Key Configured: <strong>{health?.ai.configured ? 'Yes (Server-only)' : 'No'}</strong> | Circuit State:{' '}
          <strong className="uppercase">{health?.ai.circuit_state || 'closed'}</strong> | Last Success:{' '}
          {health?.ai.last_success_at || 'None yet'}
        </div>
      </section>

      {/* Triage Rules */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4 text-xs">
        <h2 className="text-sm font-semibold">Triage & Verification Thresholds</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">
              Human Verification Confidence Threshold ({(settings.confidence_threshold * 100).toFixed(0)}%)
            </span>
            <input
              type="range"
              min={0.4}
              max={0.95}
              step={0.05}
              value={settings.confidence_threshold}
              onChange={(e) => updateSettings({ confidence_threshold: Number(e.target.value) })}
              className="w-full"
            />
          </label>

          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">
              Duplicate Similarity Threshold ({(settings.duplicate_similarity_threshold * 100).toFixed(0)}%)
            </span>
            <input
              type="range"
              min={0.2}
              max={0.8}
              step={0.05}
              value={settings.duplicate_similarity_threshold}
              onChange={(e) => updateSettings({ duplicate_similarity_threshold: Number(e.target.value) })}
              className="w-full"
            />
          </label>
        </div>
      </section>

      {/* Appearance & Security */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3 text-xs">
        <h2 className="text-sm font-semibold">Appearance & Security Controls</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-left"
          >
            <span>Theme Mode</span>
            <span className="font-semibold capitalize">{theme}</span>
          </button>

          <label className="flex items-center justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 cursor-pointer">
            <span>Reduced Motion</span>
            <input
              type="checkbox"
              checked={settings.reduced_motion}
              onChange={(e) => updateSettings({ reduced_motion: e.target.checked })}
            />
          </label>

          <label className="flex items-center justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 cursor-pointer">
            <span>Mask Citizen PII in Views</span>
            <input
              type="checkbox"
              checked={settings.pii_masking_enabled}
              onChange={(e) => updateSettings({ pii_masking_enabled: e.target.checked })}
            />
          </label>

          <label className="space-y-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
            <span className="text-[var(--text-muted)]">Operator Role</span>
            <select
              value={settings.operator_role}
              onChange={(e) =>
                updateSettings({ operator_role: e.target.value as typeof settings.operator_role })
              }
              className="w-full bg-transparent font-medium focus:outline-none"
            >
              <option value="viewer" className="bg-[var(--bg-surface)]">Viewer</option>
              <option value="operator" className="bg-[var(--bg-surface)]">Operator</option>
              <option value="supervisor" className="bg-[var(--bg-surface)]">Supervisor</option>
              <option value="admin" className="bg-[var(--bg-surface)]">Admin</option>
            </select>
          </label>
        </div>
      </section>
    </div>
  );
}
