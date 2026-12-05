'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  MessageSquarePlus,
  Radio,
  Send,
} from 'lucide-react';
import { useCrisis } from '@/components/providers/crisis-provider';
import { DayNightToggle } from '@/components/layout/day-night-toggle';
import { VoiceInput } from '@/components/incidents/voice-input';
import { cn } from '@/lib/utils';
import type { IncidentRecord } from '@/types/crisis';

const QUICK_TAGS = ['Flood', 'Fire', 'Cyclone', 'Medical', 'Trapped / Rescue', 'Power / Road'];
const ACTIVE_BEACON_KEY = 'crisissense_active_citizen_incident';

export default function CitizenSmsAppPage() {
  const { theme, toggleTheme, submitReport, incidents, refreshAll } = useCrisis();

  const [message, setMessage] = useState('');
  const [locationHint, setLocationHint] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState<{ ok: boolean; text: string } | null>(null);
  const [activeBeacon, setActiveBeacon] = useState<IncidentRecord | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const lastSentRef = useRef<{ lat: number; lng: number; at: number } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem(ACTIVE_BEACON_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as IncidentRecord;
          if (parsed?.id && parsed.resolution_status !== 'resolved' && parsed.resolution_status !== 'rejected') {
            setActiveBeacon(parsed);
          } else {
            localStorage.removeItem(ACTIVE_BEACON_KEY);
          }
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
      },
      () => {
        // User has not granted GPS yet; manual Attach GPS button remains available
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 8000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Push live GPS coordinate updates to the server while the emergency is unresolved
  useEffect(() => {
    if (!activeBeacon || !gpsCoords) return;

    const latestMatch = incidents.find((i) => i.id === activeBeacon.id);
    if (
      latestMatch &&
      (latestMatch.resolution_status === 'resolved' || latestMatch.resolution_status === 'rejected')
    ) {
      const doneTimer = setTimeout(() => {
        setActiveBeacon(null);
        localStorage.removeItem(ACTIVE_BEACON_KEY);
        setReceipt({
          ok: true,
          text: `Emergency ${activeBeacon.incident_code} has been resolved by the community / command center. Live GPS sharing stopped.`,
        });
      }, 0);
      return () => clearTimeout(doneTimer);
    }

    const now = Date.now();
    const prev = lastSentRef.current;
    const moved =
      !prev ||
      Math.abs(prev.lat - gpsCoords.lat) > 0.00005 ||
      Math.abs(prev.lng - gpsCoords.lng) > 0.00005;
    const stale = !prev || now - prev.at >= 10000;

    if (!moved && !stale) return;

    let cancelled = false;
    lastSentRef.current = { lat: gpsCoords.lat, lng: gpsCoords.lng, at: now };

    void fetch(`/api/incidents/${activeBeacon.id}/location`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        latitude: gpsCoords.lat,
        longitude: gpsCoords.lng,
        fallbackIncident: activeBeacon,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (data.resolved) {
          setActiveBeacon(null);
          localStorage.removeItem(ACTIVE_BEACON_KEY);
          setReceipt({
            ok: true,
            text: `Emergency ${activeBeacon.incident_code} has been resolved by the community / command center.`,
          });
        } else if (data.incident) {
          setActiveBeacon(data.incident);
          localStorage.setItem(ACTIVE_BEACON_KEY, JSON.stringify(data.incident));
          setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
          void refreshAll();
        }
      })
      .catch(() => {
        // Keep activeBeacon so next GPS tick retries
      });

    return () => {
      cancelled = true;
    };
  }, [activeBeacon, gpsCoords, incidents, refreshAll]);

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
      device_latitude: gpsCoords?.lat ?? null,
      device_longitude: gpsCoords?.lng ?? null,
    });

    setSending(false);
    if (res.ok) {
      setMessage('');
      setLocationHint('');
      setSelectedTag(null);
      if (res.incident) {
        setActiveBeacon(res.incident);
        try {
          localStorage.setItem(ACTIVE_BEACON_KEY, JSON.stringify(res.incident));
        } catch {
          // Ignore storage errors
        }
        lastSentRef.current = gpsCoords ? { lat: gpsCoords.lat, lng: gpsCoords.lng, at: Date.now() } : null;
      }
      setReceipt({
        ok: true,
        text: 'Emergency SMS transmitted to CrisisSense Command Center. Live location will keep updating until resolved.',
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
          </div>
        </div>

        {/* Prototype Safety Banner */}
        <div
          className={cn(
            'rounded-2xl px-4 py-2.5 text-xs flex items-start gap-2.5',
            theme === 'dark' ? 'bg-amber-500/15 text-amber-200' : 'bg-amber-100 text-amber-900'
          )}
        >
          <AlertTriangle
            className={cn('h-4 w-4 shrink-0 mt-0.5', theme === 'dark' ? 'text-amber-300' : 'text-amber-700')}
          />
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
                <MapPin className={cn('h-3.5 w-3.5', theme === 'dark' ? 'text-emerald-400' : 'text-emerald-700')} />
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

        {activeBeacon && (
          <div
            className={cn(
              'rounded-2xl px-4 py-3 text-xs flex items-start gap-2.5 border',
              theme === 'dark'
                ? 'bg-red-500/15 border-red-400/30 text-red-100'
                : 'bg-red-50 border-red-200 text-red-900'
            )}
          >
            <Radio className="h-4 w-4 shrink-0 mt-0.5 text-red-500 animate-pulse" />
            <div className="space-y-0.5">
              <div className="font-semibold">
                Live Help Beacon Active ({activeBeacon.incident_code})
              </div>
              <div className="text-[11px] opacity-90">
                Your emergency location stays pinned on the Command Map and updates automatically until resolved by the community.
                {gpsCoords ? ` Current GPS: ${gpsCoords.lat}, ${gpsCoords.lng}` : ''}
                {lastSyncedAt ? ` (Synced ${lastSyncedAt})` : ''}
              </div>
            </div>
          </div>
        )}

        {receipt && (
          <div
            className={cn(
              'rounded-2xl px-4 py-3 text-xs flex items-start gap-2',
              receipt.ok
                ? theme === 'dark'
                  ? 'bg-emerald-500/15 text-emerald-200'
                  : 'bg-emerald-100 text-emerald-900'
                : theme === 'dark'
                  ? 'bg-red-500/15 text-red-200'
                  : 'bg-red-100 text-red-900'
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
