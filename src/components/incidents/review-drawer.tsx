'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Edit3, ShieldAlert, X, XCircle } from 'lucide-react';
import { useCrisis } from '@/components/providers/crisis-provider';
import {
  LocationStatusBadge,
  PriorityBadge,
  ProcessingStatusBadge,
  VerificationBadge,
} from '@/components/ui/badges';
import type { IncidentCategory, IncidentRecord, InjurySeverity, PriorityLevel } from '@/types/crisis';

export function IncidentReviewDrawer({
  incident,
  onClose,
}: {
  incident: IncidentRecord | null;
  onClose: () => void;
}) {
  const { verifyIncident, settings } = useCrisis();
  const [editMode, setEditMode] = useState(false);
  const [rejectMode, setRejectMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Editable fields initialized when drawer opens
  const [priority, setPriority] = useState<PriorityLevel>(incident?.priority || 'medium');
  const [category, setCategory] = useState<IncidentCategory>(incident?.incident_type || 'unknown');
  const [locText, setLocText] = useState(incident?.location.normalized_text || incident?.location.raw_text || '');
  const [lat, setLat] = useState(incident?.location.latitude?.toString() || '');
  const [lng, setLng] = useState(incident?.location.longitude?.toString() || '');
  const [verifyLocation, setVerifyLocation] = useState(false);
  const [affected, setAffected] = useState(incident?.people_affected?.toString() || '');
  const [trapped, setTrapped] = useState(incident?.people_trapped?.toString() || '');
  const [injurySeverity, setInjurySeverity] = useState<InjurySeverity>(incident?.injuries.severity || 'unknown');
  const [notes, setNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  React.useEffect(() => {
    if (incident) {
      setPriority(incident.priority);
      setCategory(incident.incident_type);
      setLocText(incident.location.normalized_text || incident.location.raw_text || '');
      setLat(incident.location.latitude?.toString() || '');
      setLng(incident.location.longitude?.toString() || '');
      setVerifyLocation(false);
      setAffected(incident.people_affected?.toString() || '');
      setTrapped(incident.people_trapped?.toString() || '');
      setInjurySeverity(incident.injuries.severity);
      setNotes('');
      setRejectionReason('');
      setEditMode(false);
      setRejectMode(false);
      setError(null);
    }
  }, [incident]);

  if (!incident) return null;

  const displayMsg = settings?.pii_masking_enabled ? incident.masked_message : incident.original_message;

  const handleConfirm = async () => {
    setBusy(true);
    setError(null);
    const parsedLat = lat.trim() ? Number(lat) : incident.location.latitude;
    const parsedLng = lng.trim() ? Number(lng) : incident.location.longitude;
    const res = await verifyIncident(incident.id, {
      action: 'confirm',
      notes,
      verify_location: verifyLocation,
      latitude: parsedLat,
      longitude: parsedLng,
    });
    setBusy(false);
    if (!res.ok) setError(res.error || 'Failed to confirm');
    else onClose();
  };

  const handleSaveEdit = async () => {
    setBusy(true);
    setError(null);
    const parsedLat = lat.trim() ? Number(lat) : null;
    const parsedLng = lng.trim() ? Number(lng) : null;
    const res = await verifyIncident(incident.id, {
      action: 'edit',
      notes,
      updates: {
        priority,
        incident_type: category,
        location_normalized_text: locText.trim() || null,
        latitude: parsedLat,
        longitude: parsedLng,
        location_verification_status:
          verifyLocation && parsedLat !== null && parsedLng !== null
            ? 'operator_verified'
            : locText.trim()
              ? 'extracted'
              : 'missing',
        people_affected: affected.trim() ? Number(affected) : null,
        people_trapped: trapped.trim() ? Number(trapped) : null,
        injury_severity: injurySeverity,
        injuries_reported: injurySeverity !== 'unknown' ? true : incident.injuries.reported,
      },
    });
    setBusy(false);
    if (!res.ok) setError(res.error || 'Failed to save edits');
    else onClose();
  };

  const handleReject = async () => {
    if (rejectionReason.trim().length < 3) {
      setError('A rejection reason (min 3 characters) is required.');
      return;
    }
    setBusy(true);
    setError(null);
    const res = await verifyIncident(incident.id, {
      action: 'reject',
      rejection_reason: rejectionReason.trim(),
      notes,
    });
    setBusy(false);
    if (!res.ok) setError(res.error || 'Failed to reject');
    else onClose();
  };

  const handleResolve = async () => {
    setBusy(true);
    const res = await verifyIncident(incident.id, { action: 'resolve', notes });
    setBusy(false);
    if (res.ok) onClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/60 z-40"
      />
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="fixed inset-y-0 right-0 w-full max-w-xl bg-[var(--bg-surface)] border-l border-[var(--border-strong)] z-50 flex flex-col shadow-2xl"
        aria-label="Incident Review Drawer"
      >
        <div className="h-14 px-5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono text-sm font-semibold">{incident.incident_code}</span>
            <PriorityBadge priority={incident.priority} />
            <VerificationBadge status={incident.verification_status} />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-[var(--bg-muted)]"
            aria-label="Close review drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
          {/* Original Citizen Message (Immutable) */}
          <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Original Citizen Message ({incident.language})</span>
              <ProcessingStatusBadge status={incident.processing_status} />
            </div>
            <p className="text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">{displayMsg}</p>
          </section>

          {/* Audit Flags */}
          {incident.audit_flags.length > 0 && (
            <section className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
                <ShieldAlert className="h-4 w-4" />
                <span>Auditor Verification Flags</span>
              </div>
              <ul className="list-disc pl-5 text-xs text-[var(--text-secondary)] space-y-1">
                {incident.audit_flags.map((f, i) => (
                  <li key={i}>
                    <span className="font-mono text-[11px]">{f.code}</span>: {f.message}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Priority & Evidence */}
          <section className="rounded-lg border border-[var(--border-subtle)] p-4 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Priority Explanation (Score {incident.priority_score}/100)
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{incident.priority_explanation}</p>
            {incident.evidence.length > 0 && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {incident.evidence.map((ev, idx) => (
                  <span
                    key={idx}
                    className="rounded bg-[var(--bg-muted)] border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-mono"
                  >
                    {ev}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Editable or Read-only Triage Fields */}
          <section className="rounded-lg border border-[var(--border-subtle)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Extracted Triage Fields
              </span>
              <LocationStatusBadge status={incident.location.verification_status} />
            </div>

            {!editMode ? (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-[var(--text-muted)]">Category</div>
                  <div className="font-medium capitalize mt-0.5">{incident.incident_type}</div>
                </div>
                <div>
                  <div className="text-[var(--text-muted)]">Confidence</div>
                  <div className="font-medium mt-0.5">{(incident.confidence.overall * 100).toFixed(0)}%</div>
                </div>
                <div>
                  <div className="text-[var(--text-muted)]">People Affected</div>
                  <div className="font-medium mt-0.5">{incident.people_affected ?? 'Unknown (null)'}</div>
                </div>
                <div>
                  <div className="text-[var(--text-muted)]">People Trapped</div>
                  <div className="font-medium mt-0.5">{incident.people_trapped ?? 'Unknown (null)'}</div>
                </div>
                <div>
                  <div className="text-[var(--text-muted)]">Injuries</div>
                  <div className="font-medium capitalize mt-0.5">
                    {incident.injuries.reported === null ? 'Unknown' : incident.injuries.reported ? `Yes (${incident.injuries.severity})` : 'None'}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--text-muted)]">Location Text</div>
                  <div className="font-medium mt-0.5">{incident.location.normalized_text || incident.location.raw_text || 'Missing'}</div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-[var(--text-muted)]">Priority</span>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
                  >
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[var(--text-muted)]">Category</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as IncidentCategory)}
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
                  >
                    {['flood', 'cyclone', 'fire', 'earthquake', 'medical', 'rescue', 'infrastructure', 'other', 'unknown'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[var(--text-muted)]">People Affected (empty = unknown)</span>
                  <input
                    type="number"
                    min={0}
                    value={affected}
                    onChange={(e) => setAffected(e.target.value)}
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[var(--text-muted)]">People Trapped (empty = unknown)</span>
                  <input
                    type="number"
                    min={0}
                    value={trapped}
                    onChange={(e) => setTrapped(e.target.value)}
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[var(--text-muted)]">Normalized Location</span>
                  <input
                    type="text"
                    value={locText}
                    onChange={(e) => setLocText(e.target.value)}
                    placeholder="Enter verified street/ward/landmark"
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[var(--text-muted)]">Latitude</span>
                  <input
                    type="text"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    placeholder="e.g. 22.5735"
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[var(--text-muted)]">Longitude</span>
                  <input
                    type="text"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    placeholder="e.g. 88.4331"
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[var(--text-muted)]">Injury Severity</span>
                  <select
                    value={injurySeverity}
                    onChange={(e) => setInjurySeverity(e.target.value as InjurySeverity)}
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
                  >
                    <option value="unknown">Unknown</option>
                    <option value="minor">Minor</option>
                    <option value="serious">Serious</option>
                    <option value="critical">Critical</option>
                  </select>
                </label>
              </div>
            )}

            <label className="flex items-center gap-2 text-xs pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={verifyLocation}
                onChange={(e) => setVerifyLocation(e.target.checked)}
                className="rounded border-[var(--border-strong)]"
              />
              <span>Mark coordinates as Operator-Verified for Incident Map display</span>
            </label>
          </section>

          {rejectMode && (
            <section className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 space-y-2 text-xs">
              <div className="font-semibold text-red-400">Rejection Reason (Required)</div>
              <input
                type="text"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Confirmed prank / prompt injection / duplicate test message"
                className="w-full rounded-md border border-red-500/40 bg-[var(--bg-surface)] px-3 py-2"
              />
            </section>
          )}

          <label className="block space-y-1 text-xs">
            <span className="text-[var(--text-muted)]">Operator Audit Notes</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional verification notes recorded in audit log..."
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"
            />
          </label>

          {error && (
            <div className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400">
              {error}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {!editMode && !rejectMode && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleConfirm}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-medium disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Confirm</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setEditMode(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] px-3 py-1.5 text-xs font-medium"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit Fields</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setRejectMode(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20 px-3 py-1.5 text-xs font-medium"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Reject</span>
                </button>
              </>
            )}

            {editMode && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSaveEdit}
                  className="rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 text-xs font-medium disabled:opacity-50"
                >
                  Save Edits & Verify
                </button>
                <button
                  type="button"
                  onClick={() => setEditMode(false)}
                  className="rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs"
                >
                  Cancel
                </button>
              </>
            )}

            {rejectMode && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleReject}
                  className="rounded-md bg-red-600 hover:bg-red-500 text-white px-3 py-1.5 text-xs font-medium disabled:opacity-50"
                >
                  Confirm Rejection
                </button>
                <button
                  type="button"
                  onClick={() => setRejectMode(false)}
                  className="rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs"
                >
                  Cancel
                </button>
              </>
            )}
          </div>

          {incident.resolution_status !== 'resolved' && incident.resolution_status !== 'rejected' && (
            <button
              type="button"
              disabled={busy}
              onClick={handleResolve}
              className="rounded-md border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)]"
            >
              Mark Resolved
            </button>
          )}
        </div>
      </motion.aside>
    </AnimatePresence>
  );
}
