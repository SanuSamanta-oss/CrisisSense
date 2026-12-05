'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Bot,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  FlaskConical,
  Globe,
  LayoutDashboard,
  ListChecks,
  MapPin,
  Menu,
  Moon,
  PackageCheck,
  Settings,
  ShieldCheck,
  Sun,
  UserCheck,
  WifiOff,
  X,
} from 'lucide-react';
import { useCrisis } from '@/components/providers/crisis-provider';
import type { UiLocale } from '@/lib/i18n/translations';
import { cn } from '@/lib/utils';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    theme,
    toggleTheme,
    locale,
    setLocale,
    t,
    health,
    incidents,
    offlineDrafts,
    isOnline,
    settings,
    syncOfflineDrafts,
  } = useCrisis();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const criticalCount = incidents.filter(
    (i) => i.priority === 'critical' && i.resolution_status !== 'resolved' && i.resolution_status !== 'rejected'
  ).length;
  const needsReviewCount = incidents.filter((i) => i.verification_status === 'needs_verification').length;

  const navItems = [
    { href: '/', label: t.nav.commandCenter, icon: LayoutDashboard },
    { href: '/incidents', label: t.nav.liveIncidents, icon: ListChecks, badge: needsReviewCount || undefined },
    { href: '/map', label: t.nav.incidentMap, icon: MapPin },
    { href: '/intelligence', label: t.nav.aiIntelligence, icon: Cpu },
    { href: '/resources', label: t.nav.resourcePlanner, icon: PackageCheck },
    { href: '/simulation', label: t.nav.simulationLab, icon: FlaskConical },
    { href: '/trust', label: t.nav.trustReliability, icon: ShieldCheck },
    { href: '/analytics', label: t.nav.reportsAnalytics, icon: BarChart3 },
    { href: '/activity', label: t.nav.operatorActivity, icon: Activity },
    { href: '/settings', label: t.nav.controlsSettings, icon: Settings },
  ];

  const aiLabel = !settings?.ai_enabled
    ? t.status.aiPaused
    : health?.ai.configured && health.ai.circuit_state === 'closed'
      ? t.status.aiReady
      : t.status.aiUnavailable;

  const aiHealthy = Boolean(settings?.ai_enabled && health?.ai.configured && health.ai.circuit_state === 'closed');

  return (
    <MotionConfig reducedMotion={settings?.reduced_motion ? 'always' : 'user'}>
      <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        {/* Desktop Sidebar */}
        <motion.aside
          initial={false}
          animate={{ width: collapsed ? 72 : 256 }}
          transition={{ duration: 0.2, ease: 'easeInOut' }}
          className="hidden lg:flex flex-col shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] sticky top-0 h-screen z-30 select-none"
          aria-label="Primary Navigation"
        >
          <div className="h-14 flex items-center justify-between px-4 border-b border-[var(--border-subtle)]">
            <Link href="/" className="flex items-center gap-2.5 min-w-0 group">
              <div className="h-8 w-8 rounded-lg bg-white border border-[var(--border-strong)] p-1 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                <img src="/logo.png" alt="CrisisSense Logo" className="h-full w-full object-contain" />
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <div className="text-sm font-semibold tracking-tight truncate">{t.brand}</div>
                  <div className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider truncate">
                    Triage Command
                  </div>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] transition-colors"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-2.5 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors relative overflow-hidden',
                    active
                      ? 'text-blue-400 font-medium'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-blue-600/15 border border-blue-500/30 -z-10"
                    />
                  )}
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!collapsed && <span className="truncate flex-1">{item.label}</span>}
                  {!collapsed && item.badge ? (
                    <span className="ml-auto rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-semibold">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          {!collapsed && (
            <div className="p-3 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] leading-relaxed">
              <div className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)] mb-1">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <span>Prototype Notice</span>
              </div>
              {t.disclaimer}
            </div>
          )}
        </motion.aside>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileOpen(false)}
                className="fixed inset-0 bg-black/60 z-40 lg:hidden"
              />
              <motion.aside
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-y-0 left-0 w-72 bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] z-50 flex flex-col lg:hidden"
              >
                <div className="h-14 flex items-center justify-between px-4 border-b border-[var(--border-subtle)]">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-md bg-white border border-[var(--border-strong)] p-0.5 flex items-center justify-center">
                      <img src="/logo.png" alt="CrisisSense Logo" className="h-full w-full object-contain" />
                    </div>
                    <span className="font-semibold text-sm">{t.brand}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="p-1.5 rounded-md hover:bg-[var(--bg-muted)]"
                    aria-label="Close navigation"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2 text-sm',
                          active
                            ? 'bg-blue-600/15 text-blue-400 font-medium border border-blue-500/30'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Header */}
          <header className="h-14 sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur px-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-1.5 rounded-md border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]"
                aria-label="Open navigation"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="hidden sm:flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <span className="font-medium text-[var(--text-secondary)]">
                  {settings?.simulation_mode ? t.status.simulationActive : t.status.prototypeMode}
                </span>
              </div>

              <div
                className="hidden md:flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
                title="Real database connection status"
              >
                <Database className="h-3.5 w-3.5 text-blue-400" />
                <span>{health?.database.configured ? t.status.dbSupabase : t.status.dbPrototype}</span>
              </div>

              <div
                className={cn(
                  'hidden md:flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs',
                  aiHealthy
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                )}
                title={health?.ai.last_error || 'Server-side Gemini status'}
              >
                <Bot className="h-3.5 w-3.5" />
                <span>{aiLabel}</span>
              </div>

              {!isOnline && (
                <div className="flex items-center gap-1.5 rounded-md border border-red-500/40 bg-red-500/15 px-2.5 py-1 text-xs text-red-400">
                  <WifiOff className="h-3.5 w-3.5" />
                  <span>Offline</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {offlineDrafts.length > 0 && isOnline && (
                <button
                  type="button"
                  onClick={syncOfflineDrafts}
                  className="rounded-md border border-blue-500/40 bg-blue-500/15 px-2.5 py-1 text-xs font-medium text-blue-400 hover:bg-blue-500/25 transition-colors"
                >
                  Sync {offlineDrafts.length} Offline Draft(s)
                </button>
              )}

              {/* Language Selector */}
              <div className="flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1">
                <Globe className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                <select
                  aria-label="Interface language"
                  value={locale}
                  onChange={(e) => setLocale(e.target.value as UiLocale)}
                  className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
                >
                  <option value="en" className="bg-[var(--bg-surface)]">English</option>
                  <option value="hi" className="bg-[var(--bg-surface)]">हिन्दी</option>
                  <option value="bn" className="bg-[var(--bg-surface)]">বাংলা</option>
                </select>
              </div>

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative p-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4 text-[var(--text-secondary)]" />
                  {(criticalCount > 0 || needsReviewCount > 0) && (
                    <span className="absolute -top-1 -right-1 h-4 min-w-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-1">
                      {criticalCount + needsReviewCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl p-3 z-50 text-xs space-y-2">
                    <div className="font-semibold text-[var(--text-primary)] flex items-center justify-between">
                      <span>Control Room Alerts</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        Close
                      </button>
                    </div>
                    <div className="p-2 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                      Critical open incidents: <span className="font-semibold text-red-400">{criticalCount}</span>
                    </div>
                    <div className="p-2 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                      Awaiting human verification: <span className="font-semibold text-amber-400">{needsReviewCount}</span>
                    </div>
                    <div className="p-2 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                      Offline drafts queued: <span className="font-semibold">{offlineDrafts.length}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] transition-colors"
                aria-label="Toggle theme"
                title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-700" />
                )}
              </button>

              {/* Operator Profile */}
              <div className="hidden sm:flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs">
                <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span className="font-medium">{settings?.operator_name || 'Operator-01'}</span>
              </div>
            </div>
          </header>

          {/* Disclaimer Bar */}
          <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-1.5 text-[11px] text-[var(--text-secondary)] flex items-center justify-between gap-2">
            <span className="truncate">{t.disclaimer}</span>
            <span className="hidden sm:inline text-[var(--text-muted)] shrink-0">
              Every report deserves attention. Every decision deserves evidence.
            </span>
          </div>

          <main className="flex-1 p-4 md:p-6 min-w-0">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
