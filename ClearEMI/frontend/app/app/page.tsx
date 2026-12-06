'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  FileSpreadsheet,
  Lock,
  Scale,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import LoanDashboard from '@/components/loan-dashboard';
import MultiLoanPortfolio from '@/components/multi-loan-portfolio';
import { useI18n } from '@/lib/i18n';

function AnimatedStat({ target, prefix = '', suffix = '' }: { target: number; prefix?: string; suffix?: string }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let raf: number;
    const start = performance.now();
    const dur = 600;
    const tick = (now: number) => {
      const p = Math.min((now - start) / dur, 1);
      setVal(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return <>{prefix}{val.toLocaleString('en-IN')}{suffix}</>;
}

const recentCases = [
  { id: 'case_1', bank: 'HDFC Bank', issue: 'Bounce Fee Despite Balance', verdict: 'WRONGFUL', refund: '₹5,000', score: 85 },
  { id: 'case_2', bank: 'ICICI Bank', issue: 'Excess Late Fee Over Cap', verdict: 'EXCESS_CHARGE', refund: '₹354', score: 72 },
  { id: 'case_3', bank: 'State Bank of India', issue: 'Scheduled Mandate Check', verdict: 'LEGITIMATE', refund: '₹0', score: 95 },
];

export default function DashboardPage() {
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      {/* Institutional Header */}
      <div className="border-b border-[var(--dash-border)] pb-5 flex flex-wrap items-center justify-between gap-4 transition-colors duration-300">
        <div>
          <div className="font-mono-code text-[11px] text-slate-400 mb-1">Workspace / {t('navDashboardAudit')}</div>
          <h1 className="text-xl font-semibold text-white tracking-tight">{t('dashboardTitle')}</h1>
          <p className="text-xs text-slate-400 mt-1">{t('dashboardSubtitle')}</p>
        </div>
        <Link
          href="/app/new"
          className="h-9 px-4 rounded-lg bg-[var(--dash-accent)] hover:bg-[var(--dash-accent-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors duration-300"
        >
          {t('navNewAudit')} <ArrowRight size={14} />
        </Link>
      </div>

      {/* KPI Metric Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: t('kpiTotalRefundable'), val: 5354, prefix: '₹', suffix: '', color: 'text-[var(--dash-accent-text)]' },
          { label: t('kpiActiveDisputes'), val: 3, prefix: '', suffix: '', color: 'text-[var(--dash-link)]' },
          { label: t('kpiAvgScore'), val: 84, prefix: '', suffix: '/100', color: 'text-white' },
          { label: t('kpiScamsBlocked'), val: 12, prefix: '', suffix: '', color: 'text-[#F43F5E]' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-card)] p-4 transition-colors duration-300 hover:border-[var(--dash-accent-border)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400">{kpi.label}</span>
              <TrendingUp size={14} className={kpi.color} />
            </div>
            <p className={`font-mono-code tabular-nums text-2xl font-semibold mt-2 transition-colors duration-300 ${kpi.color}`}>
              <AnimatedStat target={kpi.val} prefix={kpi.prefix} suffix={kpi.suffix} />
            </p>
          </div>
        ))}
      </div>

      {/* Quick Action Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { href: '/app/new', label: t('navNewAudit'), icon: FileSpreadsheet, color: 'text-[var(--dash-link)]' },
          { href: '/app/closed-loan', label: t('navClosedLoan'), icon: Scale, color: 'text-[var(--dash-accent-text)]' },
          { href: '/app/account-blocked', label: t('navAccountBlocked'), icon: Lock, color: 'text-[var(--dash-link)]' },
          { href: '/app/fraud', label: t('navFraudShield'), icon: ShieldAlert, color: 'text-amber-400' },
        ].map((act) => {
          const Icon = act.icon;
          return (
            <Link
              key={act.href}
              href={act.href}
              className="flex items-center justify-between rounded-xl border border-[var(--dash-border)] bg-[var(--dash-card)] px-4 py-3 text-xs font-medium text-slate-200 hover:border-[var(--dash-accent-border)] transition-colors duration-300"
            >
              <span className="flex items-center gap-2.5">
                <Icon size={15} className={act.color} />
                <span>{act.label}</span>
              </span>
              <ArrowRight size={13} className="text-slate-400" aria-hidden="true" />
            </Link>
          );
        })}
      </div>

      {/* Recent Audits Table */}
      <section className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-card)] overflow-hidden transition-colors duration-300">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--dash-border)] transition-colors duration-300">
          <h2 className="text-sm font-semibold text-white">{t('recentAuditsTitle')}</h2>
          <Link href="/app/history" className="text-xs font-medium text-[var(--dash-link)] hover:underline transition-colors duration-300">
            {t('navHistory')} →
          </Link>
        </div>
        <div tabIndex={0} role="region" aria-label="Recent audits table" className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="bg-[var(--dash-card-inner)] text-slate-400 font-mono-code text-[11px] uppercase transition-colors duration-300">
              <tr>
                <th className="px-5 py-3 font-medium">Lender</th>
                <th className="px-5 py-3 font-medium">Finding</th>
                <th className="px-5 py-3 font-medium">Verdict</th>
                <th className="px-5 py-3 font-medium">Score</th>
                <th className="px-5 py-3 font-medium">Refundable</th>
                <th className="px-5 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-400/[0.1]">
              {recentCases.map((c) => (
                <tr key={c.id} className="hover:bg-white/[0.02] transition-colors duration-150">
                  <td className="px-5 py-3.5 font-medium text-white">{c.bank}</td>
                  <td className="px-5 py-3.5 text-slate-300">{c.issue}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`font-mono-code text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                        c.verdict === 'LEGITIMATE'
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                          : c.verdict === 'WRONGFUL'
                          ? 'border-[#F43F5E]/30 bg-[#F43F5E]/10 text-[#F43F5E]'
                          : 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                      }`}
                    >
                      {c.verdict}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-mono-code tabular-nums text-[var(--dash-link)] transition-colors duration-300">{c.score}/100</td>
                  <td className="px-5 py-3.5 font-mono-code tabular-nums font-semibold text-[var(--dash-accent-text)] transition-colors duration-300">{c.refund}</td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/app/case/${c.id}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--dash-border)] bg-[var(--dash-card-inner)] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-[var(--dash-accent-border)] transition-colors duration-300"
                    >
                      {t('viewCase')} <ArrowRight size={11} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Multi-Loan Portfolio, Timeline & Bounce Pattern Detector */}
      <MultiLoanPortfolio />

      {/* Interactive Statement Audit Workspace */}
      <LoanDashboard />
    </div>
  );
}
