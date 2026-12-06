'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ShieldCheck, LayoutDashboard, FileSpreadsheet, ShieldAlert,
  History, PlusCircle, LogOut, Menu, X, Lock, Ticket, Palette
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useI18n } from '@/lib/i18n';
import NetworkStatusBanner from '@/components/network-status-banner';
import { LanguageSwitcher } from '@/components/language-switcher';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dashTheme, setDashTheme] = useState<'emerald' | 'crimson'>('crimson');
  const { t } = useI18n();

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem('clearemi_dash_theme');
    } catch {}
    const initial = saved === 'emerald' ? 'emerald' : 'crimson';
    if (initial !== 'crimson') {
      const id = requestAnimationFrame(() => setDashTheme(initial));
      return () => cancelAnimationFrame(id);
    }
  }, []);

  const toggleDashTheme = () => {
    const next = dashTheme === 'emerald' ? 'crimson' : 'emerald';
    setDashTheme(next);
    try {
      localStorage.setItem('clearemi_dash_theme', next);
    } catch {}
  };

  const isCrimson = dashTheme === 'crimson';

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const sidebarNavs = [
    { href: '/app', label: t('navDashboardAudit'), icon: LayoutDashboard },
    { href: '/app/closed-loan', label: t('navClosedLoan'), icon: FileSpreadsheet },
    { href: '/app/debits', label: t('navDebits'), icon: FileSpreadsheet },
    { href: '/app/account-blocked', label: t('navAccountBlocked'), icon: Lock },
    { href: '/app/fraud', label: t('navFraudShield'), icon: ShieldAlert },
    { href: '/app/new', label: t('navNewAudit'), icon: PlusCircle },
    { href: '/app/tickets', label: 'Tickets', icon: Ticket },
    { href: '/app/history', label: t('navHistory'), icon: History },
    { href: '/safety', label: t('navSafety'), icon: ShieldCheck },
  ];

  return (
    <div
      data-dashboard-theme={dashTheme}
      className="min-h-screen flex flex-col md:flex-row bg-[var(--dash-bg)] text-slate-100 transition-colors duration-300"
    >
      {/* Desktop 240px Institutional Sidebar */}
      <aside className="hidden md:flex flex-col w-60 shrink-0 border-r border-[var(--dash-border)] bg-[var(--dash-sidebar)] py-5 px-3 sticky top-0 h-screen z-30 transition-colors duration-300">
        <div className="flex items-center justify-between gap-2 mb-7 px-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-[var(--dash-accent-soft)] border border-[var(--dash-accent-border)] flex items-center justify-center text-[var(--dash-accent-text)] transition-colors duration-300">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-semibold text-sm tracking-tight text-white">ClearEMI</span>
              <span className="font-mono-code text-xs text-slate-400">v2.4</span>
            </div>
          </div>
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={toggleDashTheme}
            aria-pressed={isCrimson}
            aria-label={isCrimson ? 'Switch to Emerald theme' : 'Switch to Crimson theme'}
            title={isCrimson ? 'Crimson theme active · Switch to Emerald' : 'Emerald theme active · Switch to Crimson'}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 font-mono-code text-[10px] font-semibold uppercase transition-colors duration-300 cursor-pointer ${
              isCrimson
                ? 'border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
            }`}
          >
            <Palette size={12} aria-hidden="true" />
            <span>{isCrimson ? 'Rose' : 'Teal'}</span>
          </motion.button>
        </div>

        <nav aria-label="Primary workspace" className="space-y-0.5 flex-1">
          {sidebarNavs.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-2.5 px-3 py-2 text-[13px] font-medium transition-colors duration-150 rounded-r-md ${
                  active ? 'text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className={`absolute inset-0 rounded-r-md border-l-2 pointer-events-none transition-colors duration-300 ${
                      isCrimson
                        ? 'border-[#F43F5E] bg-[#F43F5E]/[0.12]'
                        : 'border-[#38BDF8] bg-[#38BDF8]/[0.1]'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`relative z-10 w-4 h-4 shrink-0 transition-colors duration-300 ${
                    active ? (isCrimson ? 'text-[#FB7185]' : 'text-[#38BDF8]') : 'text-slate-500'
                  }`}
                />
                <span className="relative z-10 truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="pt-4 pb-12 border-t border-[var(--dash-border)] mt-auto space-y-2.5 px-1 transition-colors duration-300">
          {/* Upgraded Segmented Language Switcher */}
          <LanguageSwitcher compact layoutId="dash-lang-pill" accent={dashTheme} />

          <div className="px-2 py-1 flex items-center gap-2 font-mono-code text-xs text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--dash-accent)] transition-colors duration-300" aria-hidden="true" />
            <span>Engine v2.4 · Local Vault</span>
          </div>

          <Link
            href="/"
            className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors duration-150"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" /> {t('exitToLanding')}
          </Link>
        </div>
      </aside>

      {/* Mobile Top Navbar */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-[var(--dash-sidebar)] border-b border-[var(--dash-border)] sticky top-0 z-40 transition-colors duration-300">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-[var(--dash-accent-soft)] border border-[var(--dash-accent-border)] flex items-center justify-center text-[var(--dash-accent-text)]">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <span className="font-semibold text-white text-sm">ClearEMI</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleDashTheme}
            aria-pressed={isCrimson}
            aria-label={isCrimson ? 'Switch to Emerald theme' : 'Switch to Crimson theme'}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 font-mono-code text-[11px] font-semibold uppercase transition-colors duration-300 cursor-pointer ${
              isCrimson
                ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
            }`}
          >
            <Palette size={13} aria-hidden="true" />
            <span>{isCrimson ? 'Rose' : 'Teal'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-white/15 text-slate-200"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="md:hidden fixed inset-0 z-50 bg-[var(--dash-bg)]/98 p-5 flex flex-col overflow-y-auto transition-colors duration-300"
        >
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-[var(--dash-border)]">
            <span className="font-semibold text-base text-white">ClearEMI</span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-white/15 text-slate-200"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
          <nav aria-label="Mobile navigation" className="space-y-1 flex-1">
            {sidebarNavs.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-3 text-sm font-medium border-l-2 transition-colors duration-200 ${
                    active
                      ? isCrimson
                        ? 'border-[#F43F5E] bg-[#F43F5E]/[0.1] text-white'
                        : 'border-[#38BDF8] bg-[#38BDF8]/[0.08] text-white'
                      : 'border-transparent text-slate-300'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isCrimson ? 'text-[#FB7185]' : 'text-[#38BDF8]'}`} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="pt-4 border-t border-[var(--dash-border)] mt-4 space-y-3">
            <LanguageSwitcher compact layoutId="mobile-dash-lang-pill" accent={dashTheme} />
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.04]"
            >
              <LogOut className="w-4 h-4 text-slate-400" aria-hidden="true" /> {t('exitToLanding')}
            </Link>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 overflow-y-auto bg-[var(--dash-bg)] text-slate-100 p-4 sm:p-8 focus:outline-none transition-colors duration-300">
        <div className="max-w-6xl mx-auto">
          <NetworkStatusBanner />
          {children}
        </div>
      </main>
    </div>
  );
}
