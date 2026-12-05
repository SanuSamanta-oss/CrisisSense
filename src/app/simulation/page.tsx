'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FlaskConical, Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { SIMULATION_SCENARIOS } from '@/lib/data/simulation-scenarios';
import { useCrisis } from '@/components/providers/crisis-provider';
import { PriorityBadge, VerificationBadge } from '@/components/ui/badges';
import { formatRelativeTime } from '@/lib/utils';

export default function SimulationLabPage() {
  const { simIncidents, submitReport, resetSimulation, updateSettings, t } = useCrisis();

  const [scenarioId, setScenarioId] = useState(SIMULATION_SCENARIOS[0].id);
  const [stepIndex, setStepIndex] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scenario = SIMULATION_SCENARIOS.find((s) => s.id === scenarioId) || SIMULATION_SCENARIOS[0];
  const totalSteps = scenario.steps.length;

  const runNextStep = async (idx: number) => {
    if (idx >= totalSteps) {
      setRunning(false);
      await updateSettings({ simulation_mode: false });
      return;
    }
    const step = scenario.steps[idx];
    await submitReport({
      message: step.message,
      source_channel: 'simulation',
      is_simulation: true,
    });
    setStepIndex(idx + 1);
  };

  useEffect(() => {
    if (!running) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }
    if (stepIndex >= totalSteps) {
      setRunning(false);
      return;
    }
    const delayMs = Math.max(600, Math.round(2200 / speed));
    timerRef.current = setTimeout(() => {
      runNextStep(stepIndex);
    }, delayMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  });

  const handleStartOrResume = async () => {
    await updateSettings({ simulation_mode: true });
    setRunning(true);
  };

  const handlePause = () => {
    setRunning(false);
  };

  const handleReset = async () => {
    setRunning(false);
    setStepIndex(0);
    await resetSimulation();
    await updateSettings({ simulation_mode: false });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t.nav.simulationLab} — Simulate Night</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Synthetic disaster replay isolated from operational records. Never dispatches to real emergency services.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-400">
          <FlaskConical className="h-3.5 w-3.5" />
          Synthetic Simulation Environment
        </span>
      </div>

      {/* Controls */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1 text-xs">
            <span className="text-[var(--text-muted)]">Disaster Scenario</span>
            <select
              aria-label="Simulation scenario"
              value={scenarioId}
              disabled={running}
              onChange={(e) => {
                setScenarioId(e.target.value as typeof scenarioId);
                setStepIndex(0);
              }}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"
            >
              {SIMULATION_SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[var(--text-secondary)] pt-1">{scenario.description}</p>
          </label>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between text-[var(--text-muted)]">
              <span>Timeline Progress: Step {stepIndex} of {totalSteps}</span>
              <select
                aria-label="Playback speed"
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5"
              >
                <option value={0.5}>0.5x Speed</option>
                <option value={1}>1x Speed</option>
                <option value={2}>2x Speed</option>
              </select>
            </div>
            <input
              type="range"
              min={0}
              max={totalSteps}
              value={stepIndex}
              onChange={(e) => setStepIndex(Number(e.target.value))}
              aria-label="Simulation timeline slider"
              className="w-full"
            />
            <div className="flex flex-wrap gap-2 pt-1">
              {!running ? (
                <button
                  type="button"
                  disabled={stepIndex >= totalSteps}
                  onClick={handleStartOrResume}
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white px-3 py-1.5 font-medium"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>{stepIndex === 0 ? 'Start Simulation' : 'Resume'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePause}
                  className="inline-flex items-center gap-1.5 rounded-md bg-amber-600 hover:bg-amber-500 text-white px-3 py-1.5 font-medium"
                >
                  <Pause className="h-3.5 w-3.5" />
                  <span>Pause</span>
                </button>
              )}
              <button
                type="button"
                disabled={running || stepIndex >= totalSteps}
                onClick={() => runNextStep(stepIndex)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] px-3 py-1.5 hover:bg-[var(--bg-muted)] disabled:opacity-40"
              >
                <StepForward className="h-3.5 w-3.5" />
                <span>Step Forward</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-md border border-red-500/40 text-red-400 px-3 py-1.5 hover:bg-red-500/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t.actions.resetSimulation}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Synthetic Incident Stream */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Simulated Triage Stream ({simIncidents.length})</h2>
          <span className="text-[11px] text-[var(--text-muted)]">Isolated from operational queue</span>
        </div>

        {simIncidents.length === 0 ? (
          <div className="rounded-md border border-dashed border-[var(--border-strong)] p-8 text-center text-xs text-[var(--text-muted)]">
            Press Start Simulation or Step Forward to replay synthetic multilingual distress messages.
          </div>
        ) : (
          <div className="space-y-2.5">
            {simIncidents.map((inc) => (
              <div
                key={inc.id}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-amber-500/15 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                      SIMULATION
                    </span>
                    <span className="font-mono font-semibold">{inc.incident_code}</span>
                    <PriorityBadge priority={inc.priority} />
                    <VerificationBadge status={inc.verification_status} />
                  </div>
                  <span className="text-[var(--text-muted)]">{formatRelativeTime(inc.created_at)}</span>
                </div>
                <p className="text-[var(--text-primary)]">{inc.original_message}</p>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Language: {inc.language} | Category: {inc.incident_type} | Score: {inc.priority_score} | Location:{' '}
                  {inc.location.normalized_text || 'Missing'}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
