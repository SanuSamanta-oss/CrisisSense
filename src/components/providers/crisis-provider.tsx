'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { TRANSLATIONS, type TranslationBundle, type UiLocale } from '@/lib/i18n/translations';
import { createSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { listOfflineDrafts, removeOfflineDraft, saveOfflineDraft, type OfflineDraft } from '@/lib/offline/drafts';
import type {
  AppSettings,
  AuditLogEntry,
  DuplicateCandidate,
  EvaluationRunResult,
  IncidentCategory,
  IncidentEvent,
  IncidentRecord,
  PriorityLevel,
  ResourceInventoryItem,
  ResourceSuggestion,
  VerificationDiff,
} from '@/types/crisis';

export interface SystemHealth {
  status: string;
  mode: string;
  ai: {
    configured: boolean;
    enabled: boolean;
    circuit_state: 'closed' | 'open';
    model: string;
    last_success_at: string | null;
    last_error: string | null;
  };
  database: {
    provider: string;
    configured: boolean;
  };
}

interface CrisisContextValue {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  locale: UiLocale;
  setLocale: (loc: UiLocale) => void;
  t: TranslationBundle;
  health: SystemHealth | null;
  incidents: IncidentRecord[];
  simIncidents: IncidentRecord[];
  events: IncidentEvent[];
  verificationDiffs: VerificationDiff[];
  duplicateCandidates: DuplicateCandidate[];
  resourceSuggestions: ResourceSuggestion[];
  resourceInventory: ResourceInventoryItem[];
  auditLogs: AuditLogEntry[];
  evaluationRuns: EvaluationRunResult[];
  settings: AppSettings | null;
  offlineDrafts: OfflineDraft[];
  isOnline: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  authChecked: boolean;
  markAuthenticated: () => void;
  signOut: () => Promise<void>;
  refreshAll: () => Promise<void>;
  submitReport: (payload: {
    message: string;
    source_channel?: IncidentRecord['source_channel'];
    device_latitude?: number | null;
    device_longitude?: number | null;
    is_simulation?: boolean;
    manual_priority?: PriorityLevel;
    manual_category?: IncidentCategory;
  }) => Promise<{ ok: boolean; incident?: IncidentRecord; offlineSaved?: boolean; error?: string }>;
  submitBulk: (messages: string[], isSimulation?: boolean) => Promise<{ ok: boolean; count?: number; error?: string }>;
  verifyIncident: (id: string, body: Record<string, unknown>) => Promise<{ ok: boolean; error?: string }>;
  handleDuplicate: (candidateId: string, action: 'merge' | 'dismiss' | 'unmerge') => Promise<{ ok: boolean; error?: string }>;
  approveResource: (suggestionId: string, status: 'approved_suggestion' | 'declined') => Promise<void>;
  runEvaluation: () => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  resetSimulation: () => Promise<void>;
  syncOfflineDrafts: () => Promise<void>;
}

const CrisisContext = createContext<CrisisContextValue | null>(null);

const CACHED_INCIDENTS_KEY = 'crisissense_cached_incidents';

function readCachedIncidents(): IncidentRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CACHED_INCIDENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as IncidentRecord[]) : [];
  } catch {
    return [];
  }
}

function writeCachedIncidents(list: IncidentRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CACHED_INCIDENTS_KEY, JSON.stringify(list.slice(0, 200)));
  } catch {
    // Ignore quota errors
  }
}

export function CrisisProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [locale, setLocaleState] = useState<UiLocale>('en');
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [simIncidents, setSimIncidents] = useState<IncidentRecord[]>([]);
  const [events, setEvents] = useState<IncidentEvent[]>([]);
  const [verificationDiffs, setVerificationDiffs] = useState<VerificationDiff[]>([]);
  const [duplicateCandidates, setDuplicateCandidates] = useState<DuplicateCandidate[]>([]);
  const [resourceSuggestions, setResourceSuggestions] = useState<ResourceSuggestion[]>([]);
  const [resourceInventory, setResourceInventory] = useState<ResourceInventoryItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [evaluationRuns, setEvaluationRuns] = useState<EvaluationRunResult[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [offlineDrafts, setOfflineDrafts] = useState<OfflineDraft[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const savedTheme = (localStorage.getItem('crisissense_theme') as 'dark' | 'light') || 'dark';
    const savedLocale = (localStorage.getItem('crisissense_locale') as UiLocale) || 'en';
    const localAuthed = localStorage.getItem('crisissense_authed') === 'true';
    document.documentElement.setAttribute('data-theme', savedTheme);

    const checkAuth = async () => {
      let authed = localAuthed;
      try {
        const res = await fetch('/api/auth/session', { cache: 'no-store' });
        if (res.ok) {
          const sess = await res.json();
          if (sess.authenticated) {
            authed = true;
            localStorage.setItem('crisissense_authed', 'true');
          }
        }
      } catch {
        // Ignore network error
      }
      if (!authed && isSupabaseConfigured()) {
        const sb = createSupabaseBrowserClient();
        if (sb) {
          const { data } = await sb.auth.getSession();
          if (data.session) authed = true;
        }
      }
      setTheme(savedTheme);
      setLocaleState(savedLocale);
      setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
      setIsAuthenticated(authed);
      setAuthChecked(true);
    };
    void checkAuth();

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem('crisissense_theme', next);
      document.documentElement.setAttribute('data-theme', next);
      return next;
    });
  }, []);

  const setLocale = useCallback((loc: UiLocale) => {
    setLocaleState(loc);
    localStorage.setItem('crisissense_locale', loc);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [hRes, opRes, simRes, drafts] = await Promise.all([
        fetch('/api/health', { cache: 'no-store' }),
        fetch('/api/incidents?include_simulation=false', { cache: 'no-store' }),
        fetch('/api/incidents?simulation_only=true', { cache: 'no-store' }),
        listOfflineDrafts(),
      ]);

      if (hRes.ok) setHealth(await hRes.json());
      if (opRes.ok) {
        const data = await opRes.json();
        const serverIncidents: IncidentRecord[] = data.incidents || [];
        const cached = readCachedIncidents();
        const serverMap = new Map(serverIncidents.map((i) => [i.id, i]));
        const missingFromServer = cached.filter((c) => !c.is_simulation && !serverMap.has(c.id));

        const mergedIncidents =
          missingFromServer.length > 0
            ? [...serverIncidents, ...missingFromServer].sort(
                (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
              )
            : serverIncidents;

        if (missingFromServer.length > 0) {
          void fetch('/api/incidents/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ incidents: missingFromServer }),
          }).catch(() => {});
        }

        writeCachedIncidents(mergedIncidents);
        setIncidents(mergedIncidents);
        setEvents(data.events || []);
        setVerificationDiffs(data.verificationDiffs || []);
        setDuplicateCandidates(data.duplicateCandidates || []);
        setResourceSuggestions(data.resourceSuggestions || []);
        setResourceInventory(data.resourceInventory || []);
        setAuditLogs(data.auditLogs || []);
        setEvaluationRuns(data.evaluationRuns || []);
        setSettings(data.settings || null);
      }
      if (simRes.ok) {
        const simData = await simRes.json();
        setSimIncidents(simData.incidents || []);
      }
      setOfflineDrafts(drafts);
    } catch {
      // Network unreachable — keep existing state and surface offline drafts
      const drafts = await listOfflineDrafts();
      setOfflineDrafts(drafts);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = setTimeout(() => {
      void refreshAll();
    }, 0);
    const interval = setInterval(() => {
      void refreshAll();
    }, 5000);

    let channel: ReturnType<NonNullable<ReturnType<typeof createSupabaseBrowserClient>>['channel']> | null = null;
    const sb = createSupabaseBrowserClient();
    if (sb) {
      channel = sb
        .channel('crisissense-incidents-realtime')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'incidents' }, () => {
          void refreshAll();
        })
        .subscribe();
    }

    return () => {
      clearTimeout(initial);
      clearInterval(interval);
      if (channel && sb) {
        void sb.removeChannel(channel);
      }
    };
  }, [refreshAll]);

  const submitReport: CrisisContextValue['submitReport'] = useCallback(
    async (payload) => {
      if (!navigator.onLine) {
        const draft: OfflineDraft = {
          id: `draft-${Date.now()}`,
          message: payload.message,
          source_channel:
            payload.source_channel === 'voice_transcript' || payload.source_channel === 'manual_entry'
              ? payload.source_channel
              : 'web_intake',
          created_at: new Date().toISOString(),
          sync_status: 'pending_sync',
        };
        await saveOfflineDraft(draft);
        setOfflineDrafts(await listOfflineDrafts());
        return { ok: false, offlineSaved: true, error: 'Offline: saved locally to IndexedDB draft queue.' };
      }

      try {
        const res = await fetch('/api/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: payload.message,
            source_channel: payload.source_channel || 'web_intake',
            device_latitude: payload.device_latitude ?? null,
            device_longitude: payload.device_longitude ?? null,
            is_simulation: Boolean(payload.is_simulation),
            manual_priority: payload.manual_priority,
            manual_category: payload.manual_category,
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: 'Submission failed' }));
          return { ok: false, error: err.error || 'Submission failed' };
        }
        const created = await res.json().catch(() => null);
        const createdIncident = created?.incident as IncidentRecord | undefined;
        if (createdIncident && !createdIncident.is_simulation) {
          const existing = readCachedIncidents().filter((i) => i.id !== createdIncident.id);
          writeCachedIncidents([createdIncident, ...existing]);
        }
        await refreshAll();
        return { ok: true, incident: createdIncident };
      } catch {
        const draft: OfflineDraft = {
          id: `draft-${Date.now()}`,
          message: payload.message,
          source_channel: 'web_intake',
          created_at: new Date().toISOString(),
          sync_status: 'sync_failed',
          error: 'Network request failed',
        };
        await saveOfflineDraft(draft);
        setOfflineDrafts(await listOfflineDrafts());
        return { ok: false, offlineSaved: true, error: 'Network error: saved to offline draft queue.' };
      }
    },
    [refreshAll]
  );

  const submitBulk: CrisisContextValue['submitBulk'] = useCallback(
    async (messages, isSimulation = false) => {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: messages.map((m) => ({ message: m, source_channel: isSimulation ? 'simulation' : 'bulk_import' })),
          is_simulation: isSimulation,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Bulk import failed' }));
        return { ok: false, error: err.error };
      }
      const data = await res.json();
      await refreshAll();
      return { ok: true, count: data.count };
    },
    [refreshAll]
  );

  const verifyIncident: CrisisContextValue['verifyIncident'] = useCallback(
    async (id, body) => {
      const res = await fetch(`/api/incidents/${id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...body,
          operator_label: settings?.operator_name || 'Operator-01',
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Verification failed' }));
        return { ok: false, error: err.error };
      }
      await refreshAll();
      return { ok: true };
    },
    [refreshAll, settings?.operator_name]
  );

  const handleDuplicate: CrisisContextValue['handleDuplicate'] = useCallback(
    async (candidateId, action) => {
      const res = await fetch('/api/duplicates/merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidate_id: candidateId,
          action,
          operator_label: settings?.operator_name || 'Operator-01',
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Action blocked' }));
        return { ok: false, error: err.error };
      }
      await refreshAll();
      return { ok: true };
    },
    [refreshAll, settings?.operator_name]
  );

  const approveResource: CrisisContextValue['approveResource'] = useCallback(
    async (suggestionId, status) => {
      await fetch('/api/resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          suggestion_id: suggestionId,
          approval_status: status,
          operator_label: settings?.operator_name || 'Operator-01',
        }),
      });
      await refreshAll();
    },
    [refreshAll, settings?.operator_name]
  );

  const runEvaluation = useCallback(async () => {
    await fetch('/api/evaluate', { method: 'POST' });
    await refreshAll();
  }, [refreshAll]);

  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      await refreshAll();
    },
    [refreshAll]
  );

  const resetSimulation = useCallback(async () => {
    await fetch('/api/incidents?scope=simulation', { method: 'DELETE' });
    await refreshAll();
  }, [refreshAll]);

  const syncOfflineDrafts = useCallback(async () => {
    const drafts = await listOfflineDrafts();
    for (const draft of drafts) {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: draft.message,
          source_channel: draft.source_channel,
          is_simulation: false,
        }),
      });
      if (res.ok) {
        await removeOfflineDraft(draft.id);
      }
    }
    await refreshAll();
  }, [refreshAll]);

  const markAuthenticated = useCallback(() => {
    localStorage.setItem('crisissense_authed', 'true');
    setIsAuthenticated(true);
  }, []);

  const signOut = useCallback(async () => {
    localStorage.removeItem('crisissense_authed');
    setIsAuthenticated(false);
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    if (isSupabaseConfigured()) {
      const sb = createSupabaseBrowserClient();
      if (sb) await sb.auth.signOut();
    }
  }, []);

  return (
    <CrisisContext.Provider
      value={{
        theme,
        toggleTheme,
        locale,
        setLocale,
        t: TRANSLATIONS[locale],
        health,
        incidents,
        simIncidents,
        events,
        verificationDiffs,
        duplicateCandidates,
        resourceSuggestions,
        resourceInventory,
        auditLogs,
        evaluationRuns,
        settings,
        offlineDrafts,
        isOnline,
        isLoading,
        isAuthenticated,
        authChecked,
        markAuthenticated,
        signOut,
        refreshAll,
        submitReport,
        submitBulk,
        verifyIncident,
        handleDuplicate,
        approveResource,
        runEvaluation,
        updateSettings,
        resetSimulation,
        syncOfflineDrafts,
      }}
    >
      {children}
    </CrisisContext.Provider>
  );
}

export function useCrisis() {
  const ctx = useContext(CrisisContext);
  if (!ctx) throw new Error('useCrisis must be used inside CrisisProvider');
  return ctx;
}
