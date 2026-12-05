'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  MapPin,
  MessageSquarePlus,
  Send,
} from 'lucide-react';
import { useCrisis } from '@/components/providers/crisis-provider';
import { DayNightToggle } from '@/components/layout/day-night-toggle';
import { VoiceInput } from '@/components/incidents/voice-input';
import { cn } from '@/lib/utils';

const QUICK_TAGS = ['Flood', 'Fire', 'Cyclone', 'Medical', 'Trapped / Rescue', 'Power / Road'];

export default function CitizenSmsAppPage() {
  const { theme, toggleTheme, submitReport } = useCrisis();

  const [message, setMessage] = useState('');
  const [locationHint, setLocationHint] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState<{ ok: boolean; text: string } | null>(null);

  const handleAttachGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setReceipt({ ok: false, text: 'GPS geolocation is not supported on this device.' });
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setGpsLoading(false);
      },
      () => {
        setGpsLoading(false);
        setReceipt({ ok: false, text: 'Location permission denied. Type your landmark manually.' });
      },
      { timeout: 6000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 3) return;
    setSending(true);
    setReceipt(null);

    const parts = [
      selectedTag ? `[${selectedTag}]` : '',
      message.trim(),
      locationHint.trim() ? `Location: ${locationHint.trim()}` : '',
      gpsCoords ? `GPS: ${gpsCoords.lat}, ${gpsCoords.lng}` : '',
    ].filter(Boolean);

    const res = await submitReport({
      message: parts.join(' '),
      source_channel: 'citizen_sms',
    });

    setSending(false);
    if (res.ok) {
      setMessage('');
      setLocationHint('');
      setSelectedTag(null);
      setReceipt({
        ok: true,
        text: 'Emergency SMS transmitted to CrisisSense Command Center for operator verification.',
      });
    } else {
      setReceipt({
        ok: false,
        text: res.error || 'Could not transmit SMS. Saved offline if supported.',
      });
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg rounded-[28px] bg-[var(--bg-surface)] shadow-2xl p-6 sm:p-8 space-y-5"
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full bg-white p-1.5 shadow-sm flex items-center justify-center">
              <img src="/logo.png" alt="CrisisSense" className="h-full w-full object-contain" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight">CrisisSense Citizen SMS</div>
              <div className="text-[11px] text-[var(--text-muted)]">Public Distress Relay Portal</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <DayNightToggle theme={theme} onToggle={toggleTheme} />
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Command</span>
            </Link>
          </div>
        </div>

        {/* Prototype Safety Banner */}
        <div className="rounded-2xl bg-amber-500/15 px-4 py-2.5 text-xs text-amber-300 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
          <span>
            Prototype Citizen SMS Relay. For life-threatening real emergencies, always call 112 or local emergency services directly.
          </span>
        </div>

        {/* Quick Emergency Tags */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-[var(--text-secondary)]">Emergency Type (Optional)</div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_TAGS.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(active ? null : tag)}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                    active
                      ? 'bg-[#334DAF] text-[#F9FBFF] shadow-sm'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
                  )}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* SMS Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="citizen-sms-input" className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <MessageSquarePlus className="h-3.5 w-3.5" />
                <span>Describe Your Emergency (Any Language)</span>
              </label>
              <VoiceInput onTranscriptReady={(text) => setMessage(text)} />
            </div>
            <textarea
              id="citizen-sms-input"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write in English, Hindi, Bengali, Hinglish, Banglish, or any language... Include how many people need help and any injuries."
              className="w-full rounded-2xl bg-[var(--bg-elevated)] p-3.5 text-sm"
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="citizen-location-input" className="text-xs font-medium text-[var(--text-secondary)] block">
              Landmark / Street / Ward (Optional)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="citizen-location-input"
                type="text"
                value={locationHint}
                onChange={(e) => setLocationHint(e.target.value)}
                placeholder="e.g. Near Salt Lake Sector 5 Block B"
                className="flex-1 rounded-full bg-[var(--bg-elevated)] px-4 py-2 text-xs"
              />
              <button
                type="button"
                onClick={handleAttachGps}
                disabled={gpsLoading}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] px-3.5 py-2 text-xs font-medium shrink-0"
              >
                <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                <span>{gpsLoading ? 'Locating...' : gpsCoords ? `${gpsCoords.lat}, ${gpsCoords.lng}` : 'Attach GPS'}</span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={sending || message.trim().length < 3}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#334DAF] hover:bg-[#7096D1] disabled:opacity-50 text-[#F9FBFF] py-3 text-sm font-medium shadow-md"
          >
            <Send className="h-4 w-4" />
            <span>{sending ? 'Sending Emergency SMS...' : 'Send Emergency SMS'}</span>
          </button>
        </form>

        {receipt && (
          <div
            className={cn(
              'rounded-2xl px-4 py-3 text-xs flex items-start gap-2',
              receipt.ok ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'
            )}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{receipt.text}</span>
          </div>
        )}
      </motion.div>
    </div>
  );
}
