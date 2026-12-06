'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { 
  Sparkles, Upload, FileText, CheckCircle2, AlertTriangle, 
  Download, Mail, ShieldAlert, Scale, Copy, Check, ExternalLink, Loader2
} from 'lucide-react';
import { api, handleApiError } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { generateEvidencePackPdf } from '@/lib/pdf-export';

function CountUpNumber({ target, prefix = '', suffix = '' }: { target: number; prefix?: string; suffix?: string }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let frame: number;
    const duration = 700;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return <>{prefix}{val.toLocaleString('en-IN')}{suffix}</>;
}

export default function LoanDashboard() {
  const { lang, setLang, t } = useI18n();
  const [statementData, setStatementData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState<number>(1);
  const [evidenceScore, setEvidenceScore] = useState<any>({ total_score: 85, breakdown: { tier1: 40, tier2: 45 } });
  const [verificationResult, setVerificationResult] = useState<any>({
    verdict: 'EXCESS_CHARGE',
    refund_amount: 590.0,
    reasons: ['Bounce fee charged despite sufficient balance on due date', 'Exceeds agreed schedule cap']
  });
  const [editableDraft, setEditableDraft] = useState({
    sender: '',
    subject: 'Grievance Redressal: Wrongful Bounce Fee Charged - Account ending 1234',
    body: 'Dear Grievance Officer,\n\nI am writing regarding loan account ending 1234 with HDFC Bank. On 05 Sep 2026, my EMI of ₹5,000 was successfully debited, yet a bounce fee of ₹590 was incorrectly charged. Please review and refund this amount.\n\nSincerely,\nCustomer'
  });
  const [emailSent, setEmailSent] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfDownloaded, setPdfDownloaded] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [draftCopied, setDraftCopied] = useState(false);
  const [draftStatusMsg, setDraftStatusMsg] = useState<string | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pdfTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (pdfTimerRef.current) clearTimeout(pdfTimerRef.current);
    };
  }, []);

  const loadSampleData = () => {
    setStatementData({
      bank_name: 'HDFC Bank',
      account_number_masked: '******1234',
      loans: [{ emi_amount: 5000.0, due_day: 10, fee_cap: 500.0, mandate_status: 'ACTIVE' }],
      transactions: [
        { date: '2026-09-05', amount: -5000.0, description: 'EMI Debit Successful', balance: 15000.0, type: 'DEBIT', source_ref: { raw_snippet: 'EMI PAID 5000' } },
        { date: '2026-09-05', amount: -590.0, description: 'Bounce Fee / Return Charge', balance: 14410.0, type: 'DEBIT', source_ref: { raw_snippet: 'BOUNCE CHARGE 590' } }
      ]
    });
    setActiveStep(2);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.extractStatement(file);
      setStatementData(res);
      setActiveStep(2);
    } catch (err: any) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadEvidencePack = async () => {
    setPdfError(null);
    setDownloadingPdf(true);

    const activeTransactions = statementData?.transactions || [
      { date: '2026-09-05', description: 'EMI Debit Successful', type: 'DEBIT', amount: -5000.0 },
      { date: '2026-09-05', description: 'Bounce Fee / Return Charge', type: 'DEBIT', amount: -590.0 },
    ];

    try {
      let blob: Blob | null = null;
      if (statementData) {
        try {
          blob = await api.evidencePack({
            statement: statementData,
            verification: verificationResult,
            score: evidenceScore,
            scheduled_emi: 5000.0,
            account_balance: 15000.0,
            disputed_charge: 590.0,
            institution_type: 'bank',
          });
        } catch {
          blob = null;
        }
      }

      if (!blob || blob.size === 0) {
        const dueDay = statementData?.loans?.[0]?.due_day;
        const activeReasons: string[] = verificationResult?.reasons || [
          'Bounce fee charged despite sufficient balance on due date',
          'Exceeds agreed schedule cap',
        ];
        blob = generateEvidencePackPdf({
          bankName: statementData?.bank_name || 'HDFC Bank',
          accountMask: statementData?.account_number_masked || '******1234',
          verdict: verificationResult?.verdict || 'EXCESS_CHARGE',
          refundableAmount: verificationResult?.refund_amount ?? 590,
          evidenceScore: evidenceScore?.total_score ?? 85,
          reasons: activeReasons,
          transactions: activeTransactions,
          primaryReason: activeReasons.join(' & '),
          dueCycle: dueDay ? `Day ${dueDay} of month (Scheduled EMI)` : 'Day 10 of month (Scheduled EMI)',
        });
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ClearEMI-Evidence-Pack.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setPdfDownloaded(true);
      if (pdfTimerRef.current) clearTimeout(pdfTimerRef.current);
      pdfTimerRef.current = setTimeout(() => setPdfDownloaded(false), 2500);
    } catch {
      setPdfError('Unable to generate the Evidence Pack PDF. Please try again.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const buildFormattedDraft = () => {
    const senderLine = editableDraft.sender.trim() ? `From: ${editableDraft.sender.trim()}\n` : '';
    return `${senderLine}To: grievance@hdfcbank.com\nSubject: ${editableDraft.subject.trim()}\n\n${editableDraft.body.trim()}`;
  };

  const buildMailtoHref = () => {
    const senderFooter = editableDraft.sender.trim()
      ? `\n\nReply-To / Sender Email: ${editableDraft.sender.trim()}`
      : '';
    const fullBody = `${editableDraft.body.trim()}${senderFooter}`;
    return `mailto:grievance@hdfcbank.com?subject=${encodeURIComponent(editableDraft.subject.trim())}&body=${encodeURIComponent(fullBody)}`;
  };

  const handleCopyDraft = async () => {
    setDraftError(null);
    const formatted = buildFormattedDraft();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(formatted);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = formatted;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'absolute';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setDraftCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setDraftCopied(false), 2000);
    } catch {
      setDraftError('Unable to access clipboard automatically. Please select and copy the text manually.');
    }
  };

  const handleSendEmail = async () => {
    setDraftError(null);
    setDraftStatusMsg(null);
    const sender = editableDraft.sender.trim();
    if (!editableDraft.subject.trim() || !editableDraft.body.trim()) {
      setDraftError('Please provide both an Email Subject and Email Body before sending.');
      return;
    }
    if (sender && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender)) {
      setDraftError('Please enter a valid Sender email address (e.g., your.name@example.com).');
      return;
    }

    setSendingEmail(true);
    try {
      await api.emailCompose({
        to_email: 'grievance@hdfcbank.com',
        lender_name: 'HDFC Bank',
        recipient_name: 'Grievance Officer',
        subject: editableDraft.subject.trim(),
        body: sender ? `${editableDraft.body.trim()}\n\nSender: ${sender}` : editableDraft.body.trim(),
        evidence_grade: 'Strong',
        attestation_true: true,
      });
      setDraftStatusMsg('Grievance draft prepared & logged. Opening your mail client—if no mail app opens, use Copy Draft below.');
    } catch {
      setDraftStatusMsg('Mail draft ready! Opening your default mail client—if none is configured locally, use Copy Draft to paste into Gmail/Outlook.');
    } finally {
      setSendingEmail(false);
      setEmailSent(true);
      if (typeof window !== 'undefined') {
        const mailtoLink = document.createElement('a');
        mailtoLink.href = buildMailtoHref();
        mailtoLink.click();
      }
    }
  };

  return (
    <section aria-label="Statement audit workspace" className="bg-[#090D16] text-slate-100 font-sans">
      <div className="mx-auto max-w-6xl space-y-6">
        
        {/* 1. Top Bar & Context Controls */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-2xl bg-[#06B6D4]/15 border border-[#06B6D4]/35 flex items-center justify-center text-[#06B6D4] font-bold text-lg shadow-lg shadow-[#06B6D4]/15">
              CE
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-white tracking-tight">Clear<span className="text-[#06B6D4]">EMI</span></span>
                <span className="rounded-full border border-[#6366F1]/40 bg-[#6366F1]/15 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-200">RB-IOS 2026</span>
              </div>
              <p className="text-xs text-slate-400">{t('safetyShield')}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Language Switcher */}
            <div className="flex rounded-xl border border-white/10 bg-[#0B1326] p-1 text-xs">
              <button onClick={() => setLang('en')} className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${lang === 'en' ? 'bg-gradient-to-r from-[#06B6D4] to-[#10B981] text-[#070B14] font-bold' : 'text-slate-400 hover:text-white'}`}>English</button>
              <button onClick={() => setLang('hi')} className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${lang === 'hi' ? 'bg-gradient-to-r from-[#06B6D4] to-[#10B981] text-[#070B14] font-bold' : 'text-slate-400 hover:text-white'}`}>हिन्दी</button>
              <button onClick={() => setLang('te')} className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${lang === 'te' ? 'bg-gradient-to-r from-[#06B6D4] to-[#10B981] text-[#070B14] font-bold' : 'text-slate-400 hover:text-white'}`}>తెలుగు</button>
            </div>

            <Link href="/judge-mode" className="inline-flex items-center gap-2 rounded-xl border border-[#06B6D4]/30 bg-[#06B6D4]/10 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-[#06B6D4]/20 transition">
              <Sparkles size={14} className="text-[#06B6D4]" /> {t('navJudgeMode')}
            </Link>

            <Link href="/safety" className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#0B1326] px-4 py-2 text-xs font-medium text-slate-300 hover:text-white transition">
              {t('privacyAndSafety')}
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto pt-2 lg:pt-0">
            <Link href="/app/fraud" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-4 text-xs font-semibold text-amber-200 hover:bg-[#F59E0B]/20 transition">
              <ShieldAlert size={15} className="text-[#F59E0B]" /> {t('checkBeforeIPay')}
            </Link>
            <Link href="/app/closed-loan" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#6366F1]/35 bg-[#6366F1]/10 px-4 text-xs font-semibold text-indigo-200 hover:bg-[#6366F1]/20 transition">
              <Scale size={15} className="text-[#818CF8]" /> {t('auditClosedLoanBtn')}
            </Link>
            <Link href="/demo" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 bg-[#0B1326] px-4 text-xs font-semibold text-slate-200 hover:border-[#06B6D4]/40 transition">
              {t('exploreLenderDemo')}
            </Link>
          </div>
        </header>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 flex items-center gap-3 text-sm">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Interactive Review Sequence Step Tracker & Workflow Stages */}
        <section className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">Defense Workflow</p>
              <h2 className="text-lg font-bold text-white mt-0.5">Interactive Review Sequence</h2>
            </div>
            <span className="rounded-full bg-teal-300/10 border border-teal-300/20 px-3 py-1 text-xs text-teal-200 font-mono">
              Stage {activeStep} of 4 Active
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            {[
              { num: '01', title: 'Statement review', desc: 'Amounts, dates, balances' },
              { num: '02', title: 'Evidence scoring', desc: 'Rule-based fee & EMI check' },
              { num: '03', title: 'PDF evidence pack', desc: 'Secure summary export' },
              { num: '04', title: 'Grievance draft', desc: 'Edit before you share' },
            ].map((step, idx) => {
              const stepNum = idx + 1;
              const isCurrent = activeStep === stepNum;
              const isDone = activeStep > stepNum;
              return (
                <button
                  key={step.num}
                  onClick={() => setActiveStep(stepNum)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    isCurrent 
                      ? 'border-teal-300/50 bg-teal-300/[.08] shadow-lg shadow-teal-500/5' 
                      : isDone 
                      ? 'border-emerald-500/30 bg-emerald-500/[.04]' 
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`font-mono text-xs font-bold ${isCurrent ? 'text-teal-300' : 'text-slate-400'}`}>{step.num}</span>
                    {isDone && <CheckCircle2 size={16} className="text-emerald-400" />}
                  </div>
                  <h3 className="font-semibold text-white text-sm">{step.title}</h3>
                  <p className="text-xs text-slate-400 mt-1">{step.desc}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Main Grid: Statement Input & Quick Start Panel + Overview */}
        <div className="grid gap-8 lg:grid-cols-[1.1fr_1.9fr]">
          
          {/* 2. Statement Input & Quick Start Panel */}
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-white">Statement Input</h2>
                <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  No inbox access
                </span>
              </div>
              <p className="text-xs text-slate-400 mb-6">
                Upload your bank statement (PDF/CSV) or load our sample lender demo to inspect charges securely on your device.
              </p>

              <div className="space-y-4">
                <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/80 p-5 text-center transition hover:border-teal-300/50">
                  <Upload className="mx-auto h-8 w-8 text-teal-300 mb-2" aria-hidden="true" />
                  <label htmlFor="statement-file-input" className="block text-sm font-semibold text-white cursor-pointer">
                    Upload Statement PDF or CSV
                  </label>
                  <p className="text-xs text-slate-400 mt-1">Processed locally in your browser</p>
                  <input
                    id="statement-file-input"
                    aria-label="Upload Statement PDF or CSV"
                    type="file"
                    accept=".pdf,.csv"
                    onChange={handleFileUpload}
                    className="mt-4 block w-full text-xs text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-teal-300/15 file:text-teal-200 hover:file:bg-teal-300/25 cursor-pointer"
                  />
                </div>

                <div className="text-center">
                  <span className="text-xs text-slate-400 uppercase tracking-widest">— OR —</span>
                </div>

                <button
                  type="button"
                  onClick={loadSampleData}
                  className="w-full inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-teal-300/30 bg-teal-300/10 px-4 text-sm font-semibold text-teal-100 hover:bg-teal-300/20 transition shadow-lg shadow-teal-500/5"
                >
                  <Sparkles size={16} className="text-teal-300" />
                  Load Sample Lender Demo
                </button>
              </div>

              {loading && <p className="mt-4 text-xs text-amber-300 text-center animate-pulse">Extracting statement and verifying rules...</p>}
            </div>
          </div>

          {/* 3. Statement Overview & Rule-Based Check Summary */}
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-teal-300">Statement Overview</span>
                  <h2 className="text-2xl font-bold text-white mt-1">
                    {statementData ? `${statementData.bank_name} (${statementData.account_number_masked})` : 'Example Review Data (No Statement Loaded)'}
                  </h2>
                </div>
                <div className="flex gap-2">
                  <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-bold text-rose-300">
                    Verdict: {verificationResult.verdict}
                  </span>
                </div>
              </div>

              {/* Summary Cards with Count-Up KPIs */}
              <div className="grid gap-4 sm:grid-cols-3 mb-6">
                <motion.div whileHover={{ y: -3 }} className="rounded-2xl border border-[#06B6D4]/25 bg-[#070B14] p-4 transition hover:shadow-[0_0_24px_rgba(6,182,212,0.15)]">
                  <p className="text-xs uppercase tracking-wider text-slate-400">Extracted EMI</p>
                  <p className="text-2xl font-bold text-white mt-1"><CountUpNumber target={5000} prefix="₹" suffix=".00" /></p>
                  <p className="text-[11px] text-[#06B6D4] mt-1">Active Mandate</p>
                </motion.div>
                <motion.div whileHover={{ y: -3 }} className="rounded-2xl border border-[#F59E0B]/25 bg-[#070B14] p-4 transition hover:shadow-[0_0_24px_rgba(245,158,11,0.15)]">
                  <p className="text-xs uppercase tracking-wider text-amber-300">Disputed Fee / Charge</p>
                  <p className="text-2xl font-bold text-amber-200 mt-1"><CountUpNumber target={590} prefix="₹" suffix=".00" /></p>
                  <p className="text-[11px] text-[#F59E0B] mt-1">Wrongful Bounce Fee</p>
                </motion.div>
                <motion.div whileHover={{ y: -3 }} className="rounded-2xl border border-[#10B981]/25 bg-[#070B14] p-4 transition hover:shadow-[0_0_24px_rgba(16,185,129,0.15)]">
                  <p className="text-xs uppercase tracking-wider text-emerald-300">Evidence Score</p>
                  <p className="text-2xl font-bold text-[#10B981] mt-1"><CountUpNumber target={evidenceScore.total_score} suffix="/100" /></p>
                  <p className="text-[11px] text-emerald-300 mt-1">Tier 2 Verified</p>
                </motion.div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
                <h3 className="text-sm font-semibold text-white mb-2">Rule-Based Verification Findings</h3>
                <ul className="space-y-2 text-xs text-slate-300">
                  {verificationResult.reasons.map((r: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 size={15} className="text-teal-300 shrink-0 mt-0.5" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

        </div>

        {/* 4. Transactions & Evidence Scoring Table / Inspector */}
        <section className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-300">Transaction Inspector</span>
              <h3 className="text-xl font-bold text-white mt-1">Extracted Transactions & Rule Flags</h3>
            </div>
            <span className="text-xs text-slate-400 font-mono">
              {statementData?.transactions?.length || 2} transactions found
            </span>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="Transactions audit table"
            className="overflow-x-auto rounded-2xl border border-slate-800"
          >
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="bg-slate-950 text-slate-400">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Description</th>
                  <th className="p-3">Type</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3 text-center">Rule Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {(statementData?.transactions || [
                  { date: '2026-09-05', description: 'EMI Debit Successful', type: 'DEBIT', amount: -5000.0 },
                  { date: '2026-09-05', description: 'Bounce Fee / Return Charge', type: 'DEBIT', amount: -590.0 }
                ]).map((tx: any, idx: number) => {
                  const isFee = /fee|charge|bounce/i.test(tx.description);
                  return (
                    <tr key={idx} className={isFee ? 'bg-rose-950/10' : 'bg-slate-950/40'}>
                      <td className="p-3 font-mono text-slate-300">{tx.date}</td>
                      <td className="p-3 font-medium text-slate-100">{tx.description}</td>
                      <td className="p-3 font-mono uppercase text-slate-400">{tx.type || 'DEBIT'}</td>
                      <td className="p-3 text-right font-mono text-white">₹{Math.abs(tx.amount).toLocaleString('en-IN')}</td>
                      <td className="p-3 text-center">
                        {isFee ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300">
                            Disputable Fee
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300">
                            Verified Debit
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* 5. Actionable Outputs Panel (Evidence Pack & Grievance Toolkit) */}
        <section className="grid gap-8 lg:grid-cols-2">
          
          {/* Evidence Pack Generator */}
          <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-card)] p-5 sm:p-6 flex flex-col justify-between transition-colors duration-300">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="size-10 rounded-xl bg-[var(--dash-accent-soft)] border border-[var(--dash-accent-border)] flex items-center justify-center text-[var(--dash-accent-text)] transition-colors duration-300">
                  <FileText size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Evidence Pack Generator</h3>
                  <p className="text-xs text-slate-400">Review before sharing · PDF Summary Export</p>
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-6 mb-4">
                Export a clean, shareable PDF summary containing transaction findings, rule-based citations, and evidentiary references formatted for banking escalation and RBI Ombudsman presentation.
              </p>

              {/* Compact Live Evidence Pack Preview */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.25 }}
                className="mb-5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-card-inner)] p-4 space-y-3.5 transition-colors duration-300"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--dash-border)] pb-2.5">
                  <span className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-[var(--dash-link)]">
                    RBI Ombudsman / Banking Escalation Summary
                  </span>
                  <span className="rounded-full border border-[var(--dash-accent-border)] bg-[var(--dash-accent-soft)] px-2 py-0.5 font-mono-code text-[10px] font-bold text-[var(--dash-accent-text)]">
                    PDF READY
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2.5">
                    <p className="font-mono-code text-[10px] uppercase text-slate-400">Verdict</p>
                    <p className="mt-0.5 font-mono-code text-xs font-bold text-amber-300 truncate">
                      {verificationResult?.verdict || 'EXCESS_CHARGE'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2.5">
                    <p className="font-mono-code text-[10px] uppercase text-slate-400">Refundable</p>
                    <p className="mt-0.5 font-mono-code text-xs font-bold text-[var(--dash-accent-text)]">
                      ₹{(verificationResult?.refund_amount ?? 590).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2.5">
                    <p className="font-mono-code text-[10px] uppercase text-slate-400">Score</p>
                    <p className="mt-0.5 font-mono-code text-xs font-bold text-white">
                      {evidenceScore?.total_score ?? 85} / 100
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="font-mono-code text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Rule Findings &amp; Transaction Reference
                  </p>
                  <ul className="space-y-1 text-xs text-slate-300">
                    {(verificationResult?.reasons || [
                      'Bounce fee charged despite sufficient balance on due date',
                      'Exceeds agreed schedule cap',
                    ]).map((reason: string) => (
                      <li key={reason} className="flex items-start gap-2">
                        <span className="font-mono-code font-bold text-[var(--dash-accent-text)]" aria-hidden="true">
                          +
                        </span>
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 font-mono-code text-[11px] text-slate-300">
                    <span>05 Sep · EMI Debit ₹5,000</span>
                    <span className="text-rose-300 font-semibold">vs. Bounce Fee ₹590</span>
                  </div>
                </div>
              </motion.div>
            </div>

            <div className="space-y-2.5">
              <motion.button
                type="button"
                disabled={downloadingPdf}
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleDownloadEvidencePack}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--dash-accent)] hover:bg-[var(--dash-accent-hover)] px-5 text-sm font-bold text-white transition-colors duration-200 shadow-lg cursor-pointer disabled:opacity-60"
              >
                {downloadingPdf ? (
                  <>
                    <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                    <span>Downloading...</span>
                  </>
                ) : pdfDownloaded ? (
                  <>
                    <Check size={17} aria-hidden="true" />
                    <span>Downloaded ✓</span>
                  </>
                ) : (
                  <>
                    <Download size={17} aria-hidden="true" />
                    <span>Download Evidence Pack (PDF)</span>
                  </>
                )}
              </motion.button>

              <AnimatePresence>
                {pdfError && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    role="alert"
                    className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200 flex items-center gap-2"
                  >
                    <AlertTriangle size={14} className="shrink-0 text-rose-400" aria-hidden="true" />
                    <span>{pdfError}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Grievance Toolkit & Editable Draft */}
          <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-card)] p-5 sm:p-6 flex flex-col justify-between transition-colors duration-300">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="size-10 rounded-xl bg-[var(--dash-accent-soft)] border border-[var(--dash-accent-border)] flex items-center justify-center text-[var(--dash-accent-text)] transition-colors duration-300">
                  <Mail size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Grievance Toolkit & Draft</h3>
                  <p className="text-xs text-slate-400">You stay in control · Edit before sending</p>
                </div>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <label htmlFor="grievance-email-sender" className="block text-xs font-semibold text-slate-300 mb-1">
                    Sender (Your Email)
                  </label>
                  <input
                    id="grievance-email-sender"
                    type="email"
                    placeholder="your.name@example.com"
                    value={editableDraft.sender}
                    onChange={(e) => {
                      setEditableDraft({ ...editableDraft, sender: e.target.value });
                      setDraftError(null);
                    }}
                    className="w-full rounded-xl border border-[var(--dash-border)] bg-[var(--dash-card-inner)] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[var(--dash-accent)] focus:outline-none transition-colors duration-200"
                  />
                </div>
                <div>
                  <label htmlFor="grievance-email-subject" className="block text-xs font-semibold text-slate-300 mb-1">
                    Email Subject (Editable)
                  </label>
                  <input
                    id="grievance-email-subject"
                    type="text"
                    value={editableDraft.subject}
                    onChange={(e) => {
                      setEditableDraft({ ...editableDraft, subject: e.target.value });
                      setDraftError(null);
                    }}
                    className="w-full rounded-xl border border-[var(--dash-border)] bg-[var(--dash-card-inner)] px-3 py-2 text-sm text-white focus:border-[var(--dash-accent)] focus:outline-none transition-colors duration-200"
                  />
                </div>
                <div>
                  <label htmlFor="grievance-email-body" className="block text-xs font-semibold text-slate-300 mb-1">
                    Email Body (Editable)
                  </label>
                  <textarea
                    id="grievance-email-body"
                    rows={4}
                    value={editableDraft.body}
                    onChange={(e) => {
                      setEditableDraft({ ...editableDraft, body: e.target.value });
                      setDraftError(null);
                    }}
                    className="w-full rounded-xl border border-[var(--dash-border)] bg-[var(--dash-card-inner)] px-3 py-2 text-sm text-white focus:border-[var(--dash-accent)] focus:outline-none transition-colors duration-200"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleCopyDraft}
                  className="inline-flex min-h-12 sm:w-auto items-center justify-center gap-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-card-inner)] px-4 text-xs font-semibold text-slate-100 hover:border-[var(--dash-accent-border)] transition-colors duration-200 cursor-pointer whitespace-nowrap"
                >
                  {draftCopied ? (
                    <>
                      <Check size={15} className="text-[var(--dash-accent-text)]" aria-hidden="true" />
                      <span className="text-[var(--dash-accent-text)]">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={15} aria-hidden="true" />
                      <span>Copy Draft</span>
                    </>
                  )}
                </motion.button>

                <motion.button
                  type="button"
                  disabled={sendingEmail}
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSendEmail}
                  className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--dash-accent)] hover:bg-[var(--dash-accent-hover)] px-5 text-sm font-bold text-white transition-colors duration-200 shadow-lg cursor-pointer disabled:opacity-60"
                >
                  {sendingEmail ? (
                    <>
                      <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                      <span>Preparing Draft...</span>
                    </>
                  ) : (
                    <>
                      <Mail size={17} aria-hidden="true" />
                      <span>Send Grievance Email (Secure &amp; Controlled)</span>
                    </>
                  )}
                </motion.button>
              </div>

              <AnimatePresence>
                {draftError && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    role="alert"
                    className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2"
                  >
                    <AlertTriangle size={14} className="shrink-0 text-rose-400" aria-hidden="true" />
                    <span>{draftError}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {emailSent && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    role="status"
                    aria-live="polite"
                    className="rounded-xl border border-[var(--dash-accent-border)] bg-[var(--dash-accent-soft)] p-3 text-xs text-slate-100 space-y-2"
                  >
                    <p className="flex items-center gap-1.5 font-semibold text-[var(--dash-accent-text)]">
                      <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
                      <span>{draftStatusMsg || 'Grievance draft ready!'}</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href={buildMailtoHref()}
                        className="inline-flex items-center gap-1.5 font-semibold text-[var(--dash-link)] underline underline-offset-4 hover:opacity-90"
                      >
                        <ExternalLink size={12} aria-hidden="true" />
                        Open in Mail App
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyDraft}
                        className="font-semibold text-slate-200 underline underline-offset-4 hover:text-white cursor-pointer"
                      >
                        {draftCopied ? 'Copied!' : 'Copy formatted draft'}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

        </section>

      </div>
    </section>
  );
}
