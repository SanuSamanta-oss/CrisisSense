'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, LayoutGroup, motion, MotionConfig } from 'motion/react';
import {
  Activity,
  BarChart3,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FlaskConical,
  Globe,
  LayoutDashboard,
  ListChecks,
  LogOut,
  MapPin,
  Menu,
  PackageCheck,
  Settings,
  ShieldCheck,
  UserCheck,
  WifiOff,
  X,
} from 'lucide-react';
import { useCrisis } from '@/components/providers/crisis-provider';
import { SidebarWeatherCard } from '@/components/layout/weather-card';
import { DayNightToggle } from '@/components/layout/day-night-toggle';
import { LANGUAGE_OPTIONS } from '@/lib/i18n/translations';
import { cn } from '@/lib/utils';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isStandalonePage = pathname === '/login' || pathname === '/citizen';
  const {
    theme,
    toggleTheme,
    locale,
    setLocale,
    t,
    incidents,
    offlineDrafts,
    isOnline,
    isAuthenticated,
    authChecked,
    signOut,
    settings,
    syncOfflineDrafts,
  } = useCrisis();

  useEffect(() => {
    if (authChecked && !isAuthenticated && !isStandalonePage) {
      router.replace('/login');
    }
  }, [authChecked, isAuthenticated, isStandalonePage, router]);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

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

  const currentLanguageLabel = LANGUAGE_OPTIONS.find((l) => l.code === locale)?.label || 'English';

  if (isStandalonePage) {
    return (
      <MotionConfig reducedMotion={settings?.reduced_motion ? 'always' : 'user'}>
        {children}
      </MotionConfig>
    );
  }

  if (!authChecked || !isAuthenticated) {
    return null;
  }

  return (
    <MotionConfig reducedMotion={settings?.reduced_motion ? 'always' : 'user'}>
      <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)] p-2 sm:p-3 gap-3">
        {/* Fixed Spacer for Desktop Sidebar so Main Column Never Overlaps */}
        <motion.div
          initial={false}
          animate={{ width: collapsed ? 76 : 252 }}
          transition={{ type: 'spring', stiffness: 220, damping: 28, mass: 0.9 }}
          className="hidden lg:block shrink-0"
          aria-hidden="true"
        />

        {/* Fixed Pill Blue-Gradient Desktop Sidebar (Always Still on Scroll) */}
        <motion.aside
          initial={false}
          animate={{ width: collapsed ? 76 : 252 }}
          transition={{ type: 'spring', stiffness: 220, damping: 28, mass: 0.9 }}
          className="hidden lg:flex flex-col rounded-[28px] fixed top-3 left-3 h-[calc(100vh-1.5rem)] z-30 select-none overflow-hidden shadow-xl"
          style={{
            background:
              theme === 'dark'
                ? 'linear-gradient(180deg, #334DAF 0%, #1c3282 48%, #091F5C 100%)'
                : 'linear-gradient(180deg, #7096D1 0%, #334DAF 52%, #091F5C 100%)',
          }}
          aria-label="Primary Navigation"
        >
          <div className="h-16 flex items-center justify-between px-3.5">
            <Link href="/" className="flex items-center gap-2.5 min-w-0 group">
              <div className="h-9 w-9 rounded-full bg-white p-1.5 flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform">
                <img src="/logo.png" alt="CrisisSense Logo" className="h-full w-full object-contain" />
              </div>
              <AnimatePresence initial={false}>
                {!collapsed && (
                  <motion.div
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -6 }}
                    transition={{ duration: 0.16 }}
                    className="min-w-0"
                  >
                    <div className="text-sm font-semibold tracking-tight text-white truncate">{t.brand}</div>
                    <div className="text-[10px] text-[#E8F2FE]/85 uppercase tracking-wider truncate">
                      Triage Command
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="h-7 w-7 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 transition-colors"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-1">
            <LayoutGroup id="sidebar-nav">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-full px-2.5 py-2 text-sm relative z-10',
                      active
                        ? 'text-[#091F5C] font-semibold'
                        : 'text-[#E8F2FE] hover:bg-white/15 hover:text-[#F9FBFF]'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active-pill"
                        transition={{ type: 'spring', stiffness: 190, damping: 24, mass: 0.9 }}
                        className="absolute inset-0 rounded-full bg-[#F9FBFF] shadow-md -z-10"
                      />
                    )}
                    <span
                      className={cn(
                        'h-7 w-7 rounded-full flex items-center justify-center shrink-0 transition-colors duration-200',
                        active ? 'bg-[#D0E4FE] text-[#091F5C]' : 'bg-white/15 text-[#E8F2FE]'
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <AnimatePresence initial={false}>
                      {!collapsed && (
                        <motion.span
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -6 }}
                          transition={{ duration: 0.18 }}
                          className="truncate flex-1"
                        >
                          {item.label}
                        </motion.span>
                      )}
                    </AnimatePresence>
                    {!collapsed && item.badge ? (
                      <span
                        className={cn(
                          'ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          active ? 'bg-[#334DAF] text-[#F9FBFF]' : 'bg-[#D0E4FE]/20 text-[#E8F2FE]'
                        )}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </LayoutGroup>
          </nav>

          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, height: 0, scale: 0.95 }}
                animate={{ opacity: 1, height: 'auto', scale: 1 }}
                exit={{ opacity: 0, height: 0, scale: 0.95 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="px-2.5 pb-2.5 space-y-2 overflow-hidden shrink-0"
              >
                <SidebarWeatherCard />
              </motion.div>
            )}
          </AnimatePresence>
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
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
              />
              <motion.aside
                initial={{ x: -290 }}
                animate={{ x: 0 }}
                exit={{ x: -290 }}
                transition={{ type: 'spring', stiffness: 250, damping: 30 }}
                className="fixed inset-y-2 left-2 w-72 rounded-3xl z-50 flex flex-col lg:hidden shadow-2xl overflow-hidden"
                style={{
                  background: 'linear-gradient(180deg, #334DAF 0%, #1c3282 48%, #091F5C 100%)',
                }}
              >
                <div className="h-16 flex items-center justify-between px-4">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-full bg-white p-1 flex items-center justify-center">
                      <img src="/logo.png" alt="CrisisSense Logo" className="h-full w-full object-contain" />
                    </div>
                    <span className="font-semibold text-sm text-white">{t.brand}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="h-8 w-8 rounded-full bg-white/15 text-white flex items-center justify-center"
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
                          'flex items-center gap-3 rounded-full px-3 py-2 text-sm',
                          active
                            ? 'bg-[#F9FBFF] text-[#091F5C] font-semibold'
                            : 'text-[#E8F2FE] hover:bg-white/15'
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
        <div className="flex-1 flex flex-col min-w-0 gap-3">
          {/* Top Header */}
          <header className="h-14 sticky top-3 z-20 rounded-2xl bg-[var(--bg-surface)]/90 backdrop-blur-md shadow-sm px-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden h-9 w-9 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] flex items-center justify-center"
                aria-label="Open navigation"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="hidden sm:flex items-center gap-2 rounded-full bg-[var(--bg-elevated)] shadow-sm px-3 py-1.5 text-xs">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                <span className="font-medium text-[var(--text-secondary)]">
                  {settings?.simulation_mode ? t.status.simulationActive : t.status.prototypeMode}
                </span>
              </div>

              {!isOnline && (
                <div className="flex items-center gap-1.5 rounded-full bg-red-500/15 px-3 py-1.5 text-xs text-red-400">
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
                  className="rounded-full bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-medium text-white shadow-sm"
                >
                  Sync {offlineDrafts.length} Offline Draft(s)
                </button>
              )}

              {/* Smooth Sliding Language Selector */}
              <div ref={langRef} className="relative">
                <button
                  type="button"
                  onClick={() => setLangOpen((o) => !o)}
                  aria-label="Interface language"
                  aria-expanded={langOpen}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-elevated)] shadow-sm px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition-colors"
                >
                  <Globe className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>{currentLanguageLabel}</span>
                  <motion.span
                    animate={{ rotate: langOpen ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="inline-flex"
                  >
                    <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  </motion.span>
                </button>

                <AnimatePresence>
                  {langOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.96 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute right-0 mt-2 w-36 rounded-2xl bg-[var(--bg-surface)] shadow-2xl p-1.5 z-50 space-y-1"
                    >
                      <LayoutGroup id="lang-menu">
                        {LANGUAGE_OPTIONS.map((opt) => {
                          const selected = opt.code === locale;
                          return (
                            <button
                              key={opt.code}
                              type="button"
                              onClick={() => {
                                setLocale(opt.code);
                                setLangOpen(false);
                              }}
                              className={cn(
                                'relative w-full text-left rounded-full px-3 py-1.5 text-xs font-medium z-10 transition-colors',
                                selected
                                  ? 'text-[#F9FBFF]'
                                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                              )}
                            >
                              {selected && (
                                <motion.span
                                  layoutId="lang-active-pill"
                                  transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                                  className="absolute inset-0 rounded-full bg-[#334DAF] -z-10 shadow-sm"
                                />
                              )}
                              {opt.label}
                            </button>
                          );
                        })}
                      </LayoutGroup>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative h-9 w-9 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] flex items-center justify-center"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4 text-[var(--text-secondary)]" />
                  {(criticalCount > 0 || needsReviewCount > 0) && (
                    <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-1">
                      {criticalCount + needsReviewCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-[var(--bg-surface)] shadow-2xl p-4 z-50 text-xs space-y-2">
                    <div className="font-semibold text-[var(--text-primary)] flex items-center justify-between">
                      <span>Control Room Alerts</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="rounded-full px-2 py-0.5 bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        Close
                      </button>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)]">
                      Critical open incidents: <span className="font-semibold text-red-400">{criticalCount}</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)]">
                      Awaiting human verification: <span className="font-semibold text-amber-400">{needsReviewCount}</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)]">
                      Offline drafts queued: <span className="font-semibold">{offlineDrafts.length}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Day / Night Toggle */}
              <DayNightToggle theme={theme} onToggle={toggleTheme} />

              {/* Operator Profile & Sign Out */}
              <div className="hidden sm:flex items-center gap-1.5">
                <Link
                  href="/login"
                  title="Operator Account"
                  className="flex items-center gap-2 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] shadow-sm px-3 py-1.5 text-xs transition-colors"
                >
                  <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="font-medium">{settings?.operator_name || 'Operator-01'}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  title="Sign out"
                  aria-label="Sign out"
                  className="h-8 w-8 rounded-full bg-[var(--bg-elevated)] hover:bg-red-500/20 text-[var(--text-secondary)] hover:text-red-400 shadow-sm flex items-center justify-center transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </header>

          {/* Disclaimer Pill */}
          <div className="rounded-2xl bg-[var(--bg-surface)]/75 px-4 py-2 text-[11px] text-[var(--text-secondary)] flex items-center justify-between gap-2 shadow-sm">
            <span className="truncate">{t.disclaimer}</span>
            <span className="hidden sm:inline text-[var(--text-muted)] shrink-0">
              Every report deserves attention. Every decision deserves evidence.
            </span>
          </div>

          <main className="flex-1 px-1 sm:px-2 py-2 min-w-0">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
