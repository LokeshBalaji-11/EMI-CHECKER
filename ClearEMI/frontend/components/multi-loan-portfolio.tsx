'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, Calendar, Check, Copy, CreditCard, Mail, Repeat, TrendingUp
} from 'lucide-react';
import { getAllCases, getAllTickets } from '@/lib/db';

interface BounceEvent {
  date: string;
  dayOfMonth: number;
  fee: number;
  balanceAtDebit: number;
  creditDateDay: number;
  reason: string;
}

interface LocalLoanRecord {
  id: string;
  lender: string;
  product: string;
  accountMask: string;
  emiAmount: number;
  dueDay: number;
  typicalCreditDay: number;
  nextEmiDate: string;
  feesPaid: number;
  disputedAmount: number;
  recoveredAmount: number;
  bounces: BounceEvent[];
}

const SEEDED_LOANS: LocalLoanRecord[] = [
  {
    id: 'loan_hdfc_1',
    lender: 'HDFC Bank',
    product: 'Personal Loan',
    accountMask: '••••1234',
    emiAmount: 5000,
    dueDay: 5,
    typicalCreditDay: 7,
    nextEmiDate: '2027-01-05',
    feesPaid: 1180,
    disputedAmount: 1180,
    recoveredAmount: 590,
    bounces: [
      { date: '2026-09-05', dayOfMonth: 5, fee: 590, balanceAtDebit: 1200, creditDateDay: 7, reason: 'Insufficient balance before 7th salary credit' },
      { date: '2026-10-05', dayOfMonth: 5, fee: 590, balanceAtDebit: 850, creditDateDay: 7, reason: 'Insufficient balance before 7th salary credit' },
    ],
  },
  {
    id: 'loan_icici_2',
    lender: 'ICICI Bank',
    product: 'Auto Loan',
    accountMask: '••••5678',
    emiAmount: 8500,
    dueDay: 12,
    typicalCreditDay: 7,
    nextEmiDate: '2027-01-12',
    feesPaid: 500,
    disputedAmount: 500,
    recoveredAmount: 500,
    bounces: [
      { date: '2026-10-12', dayOfMonth: 12, fee: 500, balanceAtDebit: 6400, creditDateDay: 7, reason: 'Temporary mandate mismatch (recovered)' },
    ],
  },
  {
    id: 'loan_sbi_3',
    lender: 'State Bank of India',
    product: 'Home Loan',
    accountMask: '••••9012',
    emiAmount: 15000,
    dueDay: 15,
    typicalCreditDay: 7,
    nextEmiDate: '2027-01-15',
    feesPaid: 0,
    disputedAmount: 0,
    recoveredAmount: 0,
    bounces: [],
  },
];

export default function MultiLoanPortfolio() {
  const [loans] = useState<LocalLoanRecord[]>(SEEDED_LOANS);
  const [selectedLoanId, setSelectedLoanId] = useState<string>('ALL');
  const [localSavedCount, setLocalSavedCount] = useState(0);
  const [copiedDraft, setCopiedDraft] = useState(false);

  useEffect(() => {
    Promise.all([getAllCases(), getAllTickets()])
      .then(([c, t]) => setLocalSavedCount(c.length + t.length))
      .catch(() => setLocalSavedCount(0));
  }, []);

  const activeLoans = useMemo(
    () => (selectedLoanId === 'ALL' ? loans : loans.filter((l) => l.id === selectedLoanId)),
    [loans, selectedLoanId]
  );

  const totals = useMemo(() => {
    const feesPaid = activeLoans.reduce((s, l) => s + l.feesPaid, 0);
    const disputed = activeLoans.reduce((s, l) => s + l.disputedAmount, 0);
    const recovered = activeLoans.reduce((s, l) => s + l.recoveredAmount, 0);
    const totalBounces = activeLoans.reduce((s, l) => s + l.bounces.length, 0);
    const upcomingEmiTotal = activeLoans.reduce((s, l) => s + l.emiAmount, 0);
    const bouncesByLender = activeLoans.map((l) => ({
      lender: l.lender,
      count: l.bounces.length,
      fees: l.feesPaid,
    }));
    return { feesPaid, disputed, recovered, totalBounces, upcomingEmiTotal, bouncesByLender };
  }, [activeLoans]);

  // Detect recurring bounce patterns by day of month & EMI date vs credit date
  const recurringPattern = useMemo(() => {
    for (const loan of activeLoans) {
      const dayCounts: Record<number, BounceEvent[]> = {};
      for (const b of loan.bounces) {
        dayCounts[b.dayOfMonth] = [...(dayCounts[b.dayOfMonth] || []), b];
      }
      for (const [dayStr, events] of Object.entries(dayCounts)) {
        const day = Number(dayStr);
        if (events.length >= 2) {
          const suggestedDay = Math.min(28, loan.typicalCreditDay + 3);
          return {
            loan,
            day,
            count: events.length,
            events,
            suggestedDay,
            avgBalance: Math.round(events.reduce((s, e) => s + e.balanceAtDebit, 0) / events.length),
          };
        }
      }
    }
    return null;
  }, [activeLoans]);

  const moveDateDraft = useMemo(() => {
    if (!recurringPattern) return '';
    const { loan, day, suggestedDay, count } = recurringPattern;
    return [
      `Subject: Request to Change EMI Due Date from ${day}th to ${suggestedDay}th — ${loan.product} (${loan.accountMask})`,
      '',
      `Dear ${loan.lender} Customer Care / Grievance Officer,`,
      '',
      `I hold a ${loan.product} (${loan.accountMask}) with an EMI of ₹${loan.emiAmount.toLocaleString('en-IN')} currently scheduled on the ${day}th of every month.`,
      `My regular salary/account credits arrive on the ${loan.typicalCreditDay}th, which has caused ${count} repeated bounces on the ${day}th.`,
      '',
      `Kindly update my NACH / auto-debit EMI due date from the ${day}th to the ${suggestedDay}th of each month starting next cycle to avoid further bounce fees.`,
      '',
      'Sincerely,',
      'Account Holder',
    ].join('\n');
  }, [recurringPattern]);

  const handleCopyMoveDraft = () => {
    if (!moveDateDraft) return;
    navigator.clipboard.writeText(moveDateDraft);
    setCopiedDraft(true);
    setTimeout(() => setCopiedDraft(false), 2000);
  };

  return (
    <section className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-card)] p-5 space-y-5 transition-colors duration-300" aria-labelledby="multi-loan-heading">
      {/* Header & Multi-Loan Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--dash-border)] pb-4 transition-colors duration-300">
        <div>
          <div className="font-mono-code text-[11px] uppercase tracking-wider text-[var(--dash-link)] transition-colors duration-300">
            Multi-Loan Portfolio · Local Data ({loans.length} Seeded Loans{localSavedCount > 0 ? ` · ${localSavedCount} Saved Items` : ''})
          </div>
          <h2 id="multi-loan-heading" className="text-base font-semibold text-white mt-0.5">
            Loans, Bounces &amp; EMI Date Pattern Detector
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="loan-selector" className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Filter Loan:
          </label>
          <select
            id="loan-selector"
            value={selectedLoanId}
            onChange={(e) => setSelectedLoanId(e.target.value)}
            className="h-9 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-card-inner)] px-3 text-xs text-white focus:border-[var(--dash-accent)] focus:outline-none transition-colors duration-300"
          >
            <option value="ALL">All Loans ({loans.length})</option>
            {loans.map((l) => (
              <option key={l.id} value={l.id}>
                {l.lender} · {l.product} ({l.accountMask})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Portfolio Totals Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-card-inner)] p-3.5 transition-colors duration-300">
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Fees Paid</p>
          <p className="font-mono-code tabular-nums text-lg font-semibold text-[#F43F5E] mt-1">₹{totals.feesPaid.toLocaleString('en-IN')}</p>
        </div>
        <div className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-card-inner)] p-3.5 transition-colors duration-300">
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Total Bounces</p>
          <p className="font-mono-code tabular-nums text-lg font-semibold text-amber-400 mt-1">{totals.totalBounces}</p>
        </div>
        <div className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-card-inner)] p-3.5 transition-colors duration-300">
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Disputed Amount</p>
          <p className="font-mono-code tabular-nums text-lg font-semibold text-[var(--dash-link)] mt-1 transition-colors duration-300">₹{totals.disputed.toLocaleString('en-IN')}</p>
        </div>
        <div className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-card-inner)] p-3.5 transition-colors duration-300">
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Recovered Amount</p>
          <p className="font-mono-code tabular-nums text-lg font-semibold text-[var(--dash-accent-text)] mt-1 transition-colors duration-300">₹{totals.recovered.toLocaleString('en-IN')}</p>
        </div>
        <div className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-card-inner)] p-3.5 transition-colors duration-300">
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Upcoming EMIs</p>
          <p className="font-mono-code tabular-nums text-lg font-semibold text-white mt-1">₹{totals.upcomingEmiTotal.toLocaleString('en-IN')}</p>
        </div>
      </div>

      {/* Bounces by Lender & Upcoming EMIs Timeline */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-card-inner)] p-4 space-y-2.5 transition-colors duration-300">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <TrendingUp size={13} className="text-[var(--dash-link)] transition-colors duration-300" /> Bounces by Lender &amp; Repeat-Issue Flags
          </h3>
          <div className="divide-y divide-white/10">
            {activeLoans.map((l) => {
              const hasRepeat = l.bounces.length >= 2;
              return (
                <div key={l.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-medium text-white">{l.lender}</span>{' '}
                    <span className="text-slate-400 font-mono-code">{l.accountMask}</span>
                    {hasRepeat && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono-code text-[10px] text-amber-300">
                        <Repeat size={10} /> Repeat-issue flag
                      </span>
                    )}
                  </div>
                  <div className="font-mono-code tabular-nums text-slate-300">
                    {l.bounces.length} bounce{l.bounces.length === 1 ? '' : 's'} · ₹{l.feesPaid.toLocaleString('en-IN')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-card-inner)] p-4 space-y-2.5 transition-colors duration-300">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Calendar size={13} className="text-[var(--dash-accent-text)] transition-colors duration-300" /> Upcoming EMI Timeline
          </h3>
          <div className="divide-y divide-white/10">
            {activeLoans.map((l) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <CreditCard size={13} className="text-slate-400" />
                  <span className="font-medium text-white">{l.lender} ({l.product})</span>
                </div>
                <div className="font-mono-code tabular-nums text-slate-300">
                  Due <strong className="text-white">{l.nextEmiDate}</strong> · <strong className="text-[var(--dash-accent-text)] transition-colors duration-300">₹{l.emiAmount.toLocaleString('en-IN')}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recurring Bounce Pattern Detector & Move EMI Date Draft */}
      {recurringPattern && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/[0.06] p-5 space-y-3 transition-colors duration-300">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-mono-code text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
                Recurring Bounce Pattern Detected · Day {recurringPattern.day} of Month
              </div>
              <p className="text-sm font-medium text-white">
                {recurringPattern.loan.lender} ({recurringPattern.loan.accountMask}) had {recurringPattern.count} repeated bounces on the {recurringPattern.day}th (avg balance at debit time: ₹{recurringPattern.avgBalance.toLocaleString('en-IN')} vs EMI ₹{recurringPattern.loan.emiAmount.toLocaleString('en-IN')}), while your credits arrive on the {recurringPattern.loan.typicalCreditDay}th.
              </p>
              <p className="text-xs text-amber-100/90">
                Suggestion: Move your EMI due date from the {recurringPattern.day}th to the {recurringPattern.suggestedDay}th of the month so your account is funded before the debit runs.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-card-inner)] p-3.5 font-mono-code text-xs text-slate-300 whitespace-pre-wrap transition-colors duration-300">
            {moveDateDraft}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyMoveDraft}
              className="h-9 px-4 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-card-inner)] hover:border-[var(--dash-accent-border)] text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 transition-colors duration-300 cursor-pointer"
            >
              {copiedDraft ? <Check size={13} className="text-[var(--dash-accent-text)]" /> : <Copy size={13} />}
              {copiedDraft ? 'Copied Request' : 'Copy Move-EMI-Date Request'}
            </button>
            <a
              href={`mailto:?subject=${encodeURIComponent(`Request to Move EMI Date (${recurringPattern.loan.lender})`)}&body=${encodeURIComponent(moveDateDraft)}`}
              className="h-9 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Mail size={13} /> Open Request in Mail App
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
