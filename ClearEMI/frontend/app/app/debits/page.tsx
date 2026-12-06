'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, CheckCircle2, Mail, MessageCircle, Phone, Printer,
  ShieldAlert, Smartphone, Upload, Users, Volume2
} from 'lucide-react';
import { api, handleApiError } from '@/lib/api';
import type {
  DebitGroupResult,
  MandateGuidanceResponse,
  app__models__debits__StatementLine as StatementLine,
} from '@/lib/openapi.types';
import { useI18n } from '@/lib/i18n';

const SEEDED_LENDER_LINES: StatementLine[] = [
  { date: '2026-10-05', narration: 'NACH/SAMPLE LENDER/EMI/994821', amount: -4250, mandate_reference: 'NACH-LND-4821', is_closed_loan: false },
  { date: '2026-11-05', narration: 'NACH/SAMPLE LENDER/EMI/994821', amount: -4250, mandate_reference: 'NACH-LND-4821', is_closed_loan: false },
  { date: '2026-11-06', narration: 'YOUR BANK NACH RETURN FEE / BOUNCE CHG', amount: -590, mandate_reference: 'NACH-LND-4821', is_closed_loan: false },
  { date: '2026-11-07', narration: 'SAMPLE LENDER BOUNCE PENALTY CHARGE', amount: -450, mandate_reference: 'NACH-LND-4821', is_closed_loan: false },
];

function plainEntityLabel(entityType: string, entityName: string): string {
  const t = entityType.toLowerCase();
  const n = entityName.toLowerCase();
  if (t.includes('bank') || n.includes('your bank')) return 'Your own bank';
  if (t.includes('lender') || t.includes('nbfc') || n.includes('lender')) return `A lender (${entityName})`;
  if (t.includes('app') || t.includes('upi') || t.includes('ppi')) return `An app (${entityName})`;
  return `Unknown (${entityName})`;
}

function localDetectDebits(stmtLines: StatementLine[]): DebitGroupResult[] {
  const lenderLines = stmtLines.filter((l) => /sample lender|lender/i.test(l.narration));
  const bankLines = stmtLines.filter((l) => /your bank|return\s*fee/i.test(l.narration));
  const otherLines = stmtLines.filter((l) => !lenderLines.includes(l) && !bankLines.includes(l));
  const results: DebitGroupResult[] = [];
  if (lenderLines.length) {
    const amounts = [...new Set(lenderLines.map((l) => `₹${Math.abs(Number(l.amount)).toLocaleString('en-IN')}`))];
    results.push({
      entity_id: 'sample_lender',
      entity_name: 'Sample Lender',
      entity_type: 'lender',
      rail: 'NACH',
      amount_pattern: amounts,
      frequency: 'Monthly',
      last_debit_date: lenderLines[lenderLines.length - 1].date,
      masked_mandate_reference: lenderLines[0].mandate_reference || 'NACH-LND-4821',
      flags: { bounce_detected: lenderLines.some((l) => /bounce|penalty/i.test(l.narration)), closed_loan: Boolean(lenderLines[0].is_closed_loan) },
      lender_profile_linked: true,
    });
  }
  if (bankLines.length) {
    const amounts = [...new Set(bankLines.map((l) => `₹${Math.abs(Number(l.amount)).toLocaleString('en-IN')}`))];
    results.push({
      entity_id: 'your_bank',
      entity_name: 'Your Bank',
      entity_type: 'bank',
      rail: 'NACH',
      amount_pattern: amounts,
      frequency: 'Per bounce',
      last_debit_date: bankLines[bankLines.length - 1].date,
      masked_mandate_reference: bankLines[0].mandate_reference || null,
      flags: { return_fee: true },
      lender_profile_linked: false,
    });
  }
  if (otherLines.length) {
    const amounts = [...new Set(otherLines.map((l) => `₹${Math.abs(Number(l.amount)).toLocaleString('en-IN')}`))];
    results.push({
      entity_id: 'other_entity',
      entity_name: otherLines[0].narration.slice(0, 28),
      entity_type: 'unknown',
      rail: 'AUTO_DEBIT',
      amount_pattern: amounts,
      frequency: 'Recurring',
      last_debit_date: otherLines[otherLines.length - 1].date,
      masked_mandate_reference: null,
      flags: {},
      lender_profile_linked: false,
    });
  }
  return results;
}

export default function DebitsInspectorPage() {
  const { t, lang } = useI18n();
  const [lines, setLines] = useState<StatementLine[]>([]);
  const [groups, setGroups] = useState<DebitGroupResult[]>([]);
  const [selectedEntity, setSelectedEntity] = useState<DebitGroupResult | null>(null);
  const [isClosedLoan, setIsClosedLoan] = useState(false);
  const [mandateGuidance, setMandateGuidance] = useState<MandateGuidanceResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [mandateLoading, setMandateLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runDetection = async (stmtLines: StatementLine[]) => {
    setLoading(true);
    setError(null);
    setLines(stmtLines);
    setSelectedEntity(null);
    setMandateGuidance(null);
    try {
      const result = await api.detectDebits({ lines: stmtLines });
      setGroups(result);
      if (result.length > 0) {
        setSelectedEntity(result[0]);
      }
    } catch {
      const fallback = localDetectDebits(stmtLines);
      setGroups(fallback);
      if (fallback.length > 0) {
        setSelectedEntity(fallback[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSeededLender = () => {
    void runDetection(SEEDED_LENDER_LINES);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const stmt = await api.extractStatement(file);
      const mapped: StatementLine[] = (stmt.transactions || []).map((tx: any) => ({
        date: tx.date || '2026-11-01',
        narration: tx.description || tx.source_ref?.raw_snippet || 'Debit entry',
        amount: tx.amount ?? 0,
        mandate_reference: null,
        is_closed_loan: isClosedLoan,
      }));
      await runDetection(mapped);
    } catch (err: any) {
      setError(handleApiError(err));
      setLoading(false);
    }
  };

  const loadClosedMandateGuidance = async (entity: DebitGroupResult) => {
    setMandateLoading(true);
    try {
      const res = await api.mandateGuidance({
        app_id: entity.entity_id || 'sample_lender',
        rail: entity.rail || 'NACH',
        loan_status: 'closed',
        language: lang,
        borrower_name: 'Account Holder',
        borrower_phone_masked: '******9999',
        borrower_email_masked: 'u***@example.com',
        lender_name: entity.entity_name,
        loan_account_number_masked: '******1234',
      });
      setMandateGuidance(res);
    } catch {
      setMandateGuidance({
        rail: entity.rail || 'NACH',
        loan_status: 'closed',
        warning_message: 'Do not visit the branch. Cancel the closed-loan mandate via your bank app or written email.',
        recommended_next_steps: [
          'Revoke the NACH/UPI AutoPay mandate inside your official bank or UPI app.',
          `Send the Mandate Cancellation Letter below to ${entity.entity_name} and your bank.`,
          'Attach your Loan Closure Certificate / NOC and dispute any post-closure return fees.',
        ],
        cancellation_instructions: `Your ${entity.entity_name} loan is marked closed. Revoke mandate ${entity.masked_mandate_reference || 'NACH'} via your bank app or send the printable cancellation letter below—no branch visit required.`,
        mandate_cancellation_letter: {
          body: `To: Grievance Redressal Officer, ${entity.entity_name} & Your Bank\nSubject: Immediate Cancellation of ${entity.rail} Mandate for Closed Loan (Account ending 1234)\n\nDear Officer,\n\nMy loan account with ${entity.entity_name} is closed. Please immediately cancel mandate ${entity.masked_mandate_reference || 'NACH'} and refund any post-closure bounce/return fees.\n\nSincerely,\nAccount Holder`,
        },
        printable_available: true,
        share_option_available: true,
      });
    } finally {
      setMandateLoading(false);
    }
  };

  const handleSelectEntity = (entity: DebitGroupResult) => {
    setSelectedEntity(entity);
    setMandateGuidance(null);
    if (isClosedLoan || entity.flags?.closed_loan) {
      void loadClosedMandateGuidance(entity);
    }
  };

  const handleToggleClosedLoan = (next: boolean) => {
    setIsClosedLoan(next);
    if (next && selectedEntity) {
      void loadClosedMandateGuidance(selectedEntity);
    } else {
      setMandateGuidance(null);
    }
  };

  const readListAloud = () => {
    if (!groups.length || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const summary = groups
      .map((g) => `${plainEntityLabel(g.entity_type, g.entity_name)}, rail ${g.rail}, amounts ${g.amount_pattern?.join(', ') || 'recurring'}, last date ${g.last_debit_date}.`)
      .join(' ');
    const utterance = new SpeechSynthesisUtterance(summary);
    utterance.lang = lang === 'hi' ? 'hi-IN' : lang === 'te' ? 'te-IN' : 'en-IN';
    window.speechSynthesis.speak(utterance);
  };

  const whatsappSummary = useMemo(() => {
    if (!groups.length) return '';
    const rows = groups.map(
      (g) => `- ${plainEntityLabel(g.entity_type, g.entity_name)} | Rail: ${g.rail} | Amounts: ${g.amount_pattern?.join(', ') || 'N/A'} | Last: ${g.last_debit_date}`
    );
    return [
      'ClearEMI — Who Is Taking Money From My Account?',
      ...rows,
      'Account: ending in ••••1234 (no full account numbers)',
      'Next Step: Contact each complaint target via phone/app/email (no branch visit needed).',
    ].join('\n');
  }, [groups]);

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappSummary)}`;

  // Separate bounce charge lines for selected entity ("Who Charged What" ledger)
  const bounceChargeLines = useMemo(() => {
    if (!lines.length) return [];
    const bankLine = lines.find((l) => /return\s*fee|bank.*fee|your bank/i.test(l.narration));
    const lenderLine = lines.find((l) => /penalty|bounce.*charge|lender/i.test(l.narration) && l !== bankLine && Number(l.amount) > -2000);
    const items: Array<{ actor: string; narration: string; amount: string; date: string; target: string }> = [];
    if (bankLine) {
      items.push({
        actor: "Your Bank's Return Fee",
        narration: bankLine.narration,
        amount: `₹${Math.abs(Number(bankLine.amount)).toLocaleString('en-IN')}`,
        date: bankLine.date,
        target: "Your Bank's Grievance Officer / Phone & App Support (No branch visit)",
      });
    }
    if (lenderLine) {
      items.push({
        actor: `${selectedEntity?.entity_name || 'Lender'}'s Charge`,
        narration: lenderLine.narration,
        amount: `₹${Math.abs(Number(lenderLine.amount)).toLocaleString('en-IN')}`,
        date: lenderLine.date,
        target: `${selectedEntity?.entity_name || 'Lender'} Grievance Redressal Officer (GRO)`,
      });
    }
    return items;
  }, [lines, selectedEntity]);

  return (
    <main id="main-content" className="min-h-screen bg-[#090D16] text-slate-100 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="border-b border-slate-400/[0.12] pb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-mono-code text-[11px] text-slate-400 mb-1.5">
              <Link href="/app" className="hover:text-[#38BDF8] flex items-center gap-1">
                <ArrowLeft size={12} /> Workspace
              </Link>
              <span>/</span>
              <span className="text-slate-300">{t('navDebits')}</span>
            </div>
            <h1 className="text-xl font-semibold text-white tracking-tight">{t('whoIsTakingMoneyTitle')}</h1>
            <p className="text-xs text-slate-400 mt-1">{t('whoIsTakingMoneyDetail')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {groups.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={readListAloud}
                  className="h-9 px-3.5 rounded-lg border border-white/10 bg-[#0F1623] hover:border-[#38BDF8]/50 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 size={14} className="text-[#38BDF8]" /> Read list aloud
                </button>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3.5 rounded-lg bg-[#128C7E] hover:bg-[#0f766e] text-xs font-semibold text-white inline-flex items-center gap-1.5"
                >
                  <MessageCircle size={14} /> WhatsApp handoff
                </a>
              </>
            )}
          </div>
        </div>

        {/* Statement Input / Seeded Demo */}
        <section className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="h-10 px-4 rounded-lg border border-white/10 bg-[#090D16] hover:border-[#38BDF8]/50 text-xs font-medium text-slate-200 inline-flex items-center gap-2 cursor-pointer">
              <Upload size={14} className="text-[#38BDF8]" /> Upload Statement (PDF / CSV)
              <input type="file" accept=".pdf,.csv" className="hidden" onChange={(e) => void handleFileUpload(e)} />
            </label>
            <button
              type="button"
              onClick={handleLoadSeededLender}
              className="h-10 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Load Sample Lender Statement
            </button>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isClosedLoan}
              onChange={(e) => handleToggleClosedLoan(e.target.checked)}
              className="accent-emerald-500"
            />
            <span>Loan is already closed (show mandate cancellation)</span>
          </label>
        </section>

        {loading && <p role="status" aria-live="polite" className="text-sm text-amber-200 font-mono-code">Detecting recurring debits…</p>}
        {error && <div role="alert" className="rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 p-3.5 text-xs text-[#F43F5E]">{error}</div>}

        {/* Grouped Entities Grid */}
        {groups.length > 0 && (
          <div className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="space-y-2.5">
              <h2 className="font-mono-code text-[11px] uppercase tracking-wider text-slate-400">
                Recurring Debits Grouped by Entity ({groups.length})
              </h2>
              {groups.map((g) => {
                const active = selectedEntity?.entity_id === g.entity_id && selectedEntity?.entity_name === g.entity_name;
                return (
                  <button
                    key={`${g.entity_id}-${g.entity_name}`}
                    type="button"
                    onClick={() => handleSelectEntity(g)}
                    className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                      active
                        ? 'border-[#38BDF8] bg-[#0F1623]'
                        : 'border-slate-400/[0.12] bg-[#0F1623]/70 hover:border-slate-400/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">{plainEntityLabel(g.entity_type, g.entity_name)}</span>
                      <span className="font-mono-code text-[10px] px-2 py-0.5 rounded border border-[#38BDF8]/30 bg-[#38BDF8]/10 text-[#38BDF8]">
                        {g.rail}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono-code text-xs text-slate-300 tabular-nums">
                      <span>Amount: {g.amount_pattern?.join(', ') || 'Recurring'}</span>
                      <span>Freq: {g.frequency || 'Monthly'}</span>
                      <span>Last: {g.last_debit_date}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Detail Panel: Who Charged What Ledger + No-Visit Plan + Closed Loan Mandate Cancellation */}
            {selectedEntity && (
              <div className="space-y-4">
                {/* Who Charged What Ledger */}
                <section className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">Who Charged What Ledger</h3>
                    <span className="font-mono-code text-[10px] text-emerald-400">NO BRANCH VISIT NEEDED</span>
                  </div>
                  {bounceChargeLines.length > 0 ? (
                    <div className="space-y-2.5">
                      {bounceChargeLines.map((row) => (
                        <div key={row.actor} className="rounded-lg border border-white/10 bg-[#090D16] p-3.5 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-white">{row.actor}</span>
                            <span className="font-mono-code tabular-nums text-xs font-bold text-[#F43F5E]">{row.amount}</span>
                          </div>
                          <p className="font-mono-code text-[11px] text-slate-400">{row.date} · {row.narration}</p>
                          <p className="text-xs text-[#38BDF8] pt-1">
                            <strong>Complaint Target:</strong> {row.target}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No separate bounce charges detected for this entity.</p>
                  )}
                </section>

                {/* No-Visit Plan */}
                <section className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <CheckCircle2 size={15} className="text-emerald-400" /> No-Visit Action Plan
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-lg border border-white/10 bg-[#090D16] p-3">
                      <div className="font-semibold text-white flex items-center gap-1.5"><Phone size={13} className="text-[#38BDF8]" /> Phone</div>
                      <p className="text-slate-400 mt-1">Call official customer care from the bank/lender website. Record the complaint ID.</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#090D16] p-3">
                      <div className="font-semibold text-white flex items-center gap-1.5"><Smartphone size={13} className="text-emerald-400" /> App</div>
                      <p className="text-slate-400 mt-1">Pause or revoke NACH/UPI AutoPay mandate inside your official bank or UPI app.</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#090D16] p-3">
                      <div className="font-semibold text-white flex items-center gap-1.5"><Mail size={13} className="text-amber-400" /> Email</div>
                      <p className="text-slate-400 mt-1">Send written dispute to GRO with statement snippet. Zero branch visit required.</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#090D16] p-3">
                      <div className="font-semibold text-white flex items-center gap-1.5"><Users size={13} className="text-indigo-300" /> Helper</div>
                      <p className="text-slate-400 mt-1">Review amounts and complaint targets with a trusted family member on this screen.</p>
                    </div>
                  </div>
                </section>

                {/* Closed Loan Mandate Cancellation & Printable Letters */}
                {isClosedLoan && (
                  <section className="rounded-xl border border-amber-500/30 bg-[#0F1623] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-amber-300 flex items-center gap-2">
                        <ShieldAlert size={15} /> Safe Mandate Cancellation (Closed Loan)
                      </h3>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="h-8 px-3 rounded-md border border-white/10 bg-[#090D16] text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer size={13} /> Print Letters
                      </button>
                    </div>
                    {mandateLoading ? (
                      <p role="status" aria-live="polite" className="text-sm text-amber-200">Loading mandate cancellation instructions…</p>
                    ) : mandateGuidance ? (
                      <div className="space-y-3 text-xs">
                        <p className="text-slate-200">{mandateGuidance.cancellation_instructions}</p>
                        {mandateGuidance.recommended_next_steps && (
                          <ul className="list-disc pl-4 space-y-1 text-slate-300">
                            {mandateGuidance.recommended_next_steps.map((s) => <li key={s}>{s}</li>)}
                          </ul>
                        )}
                        {mandateGuidance.mandate_cancellation_letter && (
                          <div className="rounded-lg border border-white/10 bg-[#090D16] p-3 font-mono-code text-[11px] text-slate-300 whitespace-pre-wrap">
                            {String((mandateGuidance.mandate_cancellation_letter as any).body || JSON.stringify(mandateGuidance.mandate_cancellation_letter, null, 2))}
                          </div>
                        )}
                      </div>
                    ) : null}
                  </section>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
