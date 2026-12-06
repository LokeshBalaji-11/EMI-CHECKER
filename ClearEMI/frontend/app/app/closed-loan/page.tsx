'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft, Upload, FileText, ShieldCheck, MessageSquare, Mic,
  ChevronRight, Phone, FileCheck, X, Copy, Check, AlertTriangle
} from 'lucide-react';
import { api, handleApiError } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface ClosedLoanAuditResult {
  loan_id: string;
  lender_name: string;
  product_type: string;
  borrower_name: string;
  start_date: string;
  closure_date: string;
  status: string;
  risk_score: number;
  findings: string[];
  recoverable_amount: number;
}

interface ModalResult {
  error?: string;
  email_body?: string;
  letter_body?: string;
  complaint_text?: string;
}

export default function ClosedLoanAuditPage() {
  const { t, lang } = useI18n();
  const [step, setStep] = useState<'input' | 'audit_report'>('input');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form Inputs
  const [lender, setLender] = useState('HDFC Bank');
  const [product, setProduct] = useState('Personal Loan');
  const [startDate, setStartDate] = useState('2020-01-01');
  const [closeDate, setCloseDate] = useState('2023-01-01');
  const [filerRelationship, setFilerRelationship] = useState('Son');
  const [borrowerName, setBorrowerName] = useState('Ramesh Kumar (Parent)');
  const [statementFile, setStatementFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Audit Results
  const [auditResult, setAuditResult] = useState<ClosedLoanAuditResult | null>(null);

  // Voice Input Simulation
  const [voiceInputActive, setVoiceInputActive] = useState(false);
  const [voiceText, setVoiceText] = useState('');

  // Interactive Modals
  const [activeModal, setActiveModal] = useState<'docs' | 'auth' | 'complaint' | 'escalation' | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalResult, setModalResult] = useState<ModalResult | null>(null);
  const [copied, setCopied] = useState(false);

  const handleVoiceSimulate = () => {
    setVoiceInputActive(true);
    setVoiceText('My parent Ramesh Kumar closed their HDFC Personal Loan in Jan 2023. We never received the NOC or closure certificate and want an audit.');
    setTimeout(() => {
      setBorrowerName('Ramesh Kumar');
      setLender('HDFC Bank');
      setProduct('Personal Loan');
      setCloseDate('2023-01-15');
      setFilerRelationship('Son');
      setVoiceInputActive(false);
    }, 1200);
  };

  const handleRunAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await new Promise((r) => setTimeout(r, 900));
      setAuditResult({
        loan_id: 'LN-HDFC-9021',
        lender_name: lender,
        product_type: product,
        borrower_name: borrowerName,
        start_date: startDate,
        closure_date: closeDate,
        status: 'CLOSED_WITHOUT_NOC',
        risk_score: 92,
        findings: [
          `Loan account marked closed in ledger on ${closeDate}, but No Dues Certificate (NOC) was not issued.`,
          "CIBIL status still reflects 'Active' or un-updated after 36 months.",
          'Excess interest accrued for 14 days post closure due to delayed system update.',
        ],
        recoverable_amount: 1450.0,
      });
      setStep('audit_report');
    } catch (err: unknown) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const openGeneratorModal = async (type: 'docs' | 'auth' | 'complaint' | 'escalation') => {
    setActiveModal(type);
    setModalLoading(true);
    setModalResult(null);
    try {
      if (type === 'docs') {
        setModalResult((await api.generateDocumentRequest({
          lender_name: lender,
          borrower_name: borrowerName,
          borrower_phone_masked: '******9999',
          borrower_email_masked: 'b***@example.com',
          loan_account_number_masked: '******1234',
          additional_notes: 'Requesting formal NOC, closure certificate, and complete loan statement for closed loan account.',
        })) as ModalResult);
      } else if (type === 'auth') {
        setModalResult((await api.generateAuthorisationLetter({
          lender_name: lender,
          borrower_name: borrowerName,
          borrower_phone_masked: '******9999',
          borrower_email_masked: 'b***@example.com',
          representative_name: 'Authorized Representative',
          representative_relation: filerRelationship,
          loan_account_number_masked: '******1234',
          additional_notes: `Authorising ${filerRelationship} to obtain loan closure and statement documents.`,
        })) as ModalResult);
      } else if (type === 'complaint') {
        setModalResult((await api.draftComplaint({
          lender_name: lender,
          borrower_name: borrowerName,
          loan_account_mask: '******1234',
          dispute_summary: 'Failure to issue No Dues Certificate and update CIBIL status post loan closure.',
        })) as ModalResult);
      } else if (type === 'escalation') {
        setModalResult(await api.getEscalationRules(lender, 'closed_loan') as ModalResult);
      }
    } catch (err: unknown) {
      setModalResult({ error: handleApiError(err) });
    } finally {
      setModalLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const activeStageIndex = step === 'input' ? (statementFile ? 2 : 1) : 3;
  const inputCls = 'w-full h-10 bg-[#090D16] border border-white/15 rounded-lg px-3 text-sm text-white focus:border-[#38BDF8] focus:ring-1 focus:ring-[#38BDF8] transition-colors duration-150';
  const labelCls = 'block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-[0.06em]';

  const stepsLabels = lang === 'te'
    ? ['1. లోన్ వివరాలు', '2. పత్రాల ఆధారం', '3. RBI ప్యాక్']
    : lang === 'hi'
    ? ['1. लोन विवरण', '2. दस्तावेज़ साक्ष्य', '3. RBI पैक']
    : ['1. Loan Details', '2. Document Evidence', '3. RBI Escalation Pack'];

  return (
    <section aria-label="Closed loan audit" className="min-h-screen bg-[#090D16] text-slate-100 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Structured Page Header Bar */}
        <div className="border-b border-slate-400/[0.12] pb-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 font-mono-code text-xs text-slate-400 mb-1.5">
                <Link href="/app" className="hover:text-[#38BDF8] transition-colors flex items-center gap-1">
                  <ArrowLeft size={12} aria-hidden="true" /> Workspace
                </Link>
                <span aria-hidden="true">/</span>
                <span className="text-slate-200">{t('navClosedLoan')}</span>
              </div>
              <h1 className="text-xl font-semibold text-white tracking-tight flex items-center gap-2">
                <ShieldCheck className="text-emerald-500 h-5 w-5" /> {t('closedLoanTitle')}
              </h1>
              <p className="text-slate-400 text-xs mt-1">{t('closedLoanSubtitle')}</p>
            </div>

            <motion.button
              type="button"
              onClick={handleVoiceSimulate}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border text-xs font-medium transition-colors duration-150 cursor-pointer ${
                voiceInputActive
                  ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-200'
                  : 'border-white/10 bg-[#0F1623] text-slate-300 hover:border-[#38BDF8]/50 hover:text-white'
              }`}
            >
              {voiceInputActive ? (
                <span className="inline-flex items-end gap-0.5 h-3.5" aria-hidden="true">
                  {[0, 0.15, 0.3].map((delay, i) => (
                    <motion.span
                      key={i}
                      animate={{ scaleY: [0.35, 1, 0.45] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay, ease: 'easeInOut' }}
                      className="w-0.5 h-full origin-bottom rounded-full bg-emerald-400"
                    />
                  ))}
                </span>
              ) : (
                <Mic size={13} className="text-[#38BDF8]" />
              )}
              <span>{voiceInputActive ? 'Listening...' : 'Voice Fill'}</span>
            </motion.button>
          </div>

          {/* 3-Step Horizontal Progress Indicator */}
          <div className="mt-5 grid grid-cols-3 gap-2">
            {stepsLabels.map((lbl, idx) => {
              const sNum = idx + 1;
              const active = activeStageIndex >= sNum;
              const isCurrent = activeStageIndex === sNum;
              return (
                <div key={lbl} className="space-y-1.5">
                  <div className={`relative h-1.5 rounded-full bg-white/10 overflow-hidden transition-shadow duration-200 ${isCurrent ? 'ring-2 ring-emerald-500/35' : ''}`}>
                    {active && (
                      <motion.div
                        layoutId={isCurrent ? 'closed-loan-stepper-active' : undefined}
                        initial={{ opacity: 0.7 }}
                        animate={{ opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                        className={`h-full w-full rounded-full bg-emerald-500 ${isCurrent ? 'animate-pulse' : ''}`}
                      />
                    )}
                  </div>
                  <p className={`font-mono-code text-xs flex items-center gap-1.5 ${isCurrent ? 'text-emerald-300 font-semibold' : active ? 'text-slate-200 font-medium' : 'text-slate-400'}`}>
                    {isCurrent && <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />}
                    <span>{lbl}</span>
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <AnimatePresence>
          {voiceInputActive && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="p-3.5 rounded-xl bg-[#0F1623] border border-emerald-500/40 text-slate-200 text-xs flex items-center gap-3 shadow-[0_0_24px_rgba(16,185,129,0.12)]"
            >
              <span className="inline-flex items-end gap-0.5 h-4 shrink-0" aria-hidden="true">
                {[0, 0.14, 0.28].map((delay, i) => (
                  <motion.span
                    key={i}
                    animate={{ scaleY: [0.3, 1, 0.4] }}
                    transition={{ duration: 0.55, repeat: Infinity, delay, ease: 'easeInOut' }}
                    className="w-1 h-full origin-bottom rounded-full bg-emerald-400"
                  />
                ))}
              </span>
              <span><strong className="text-white">Voice Input:</strong> &ldquo;{voiceText}&rdquo;</span>
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <div role="alert" className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-200 flex items-center gap-2.5 text-sm">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {step === 'input' ? (
          <motion.form
            onSubmit={handleRunAudit}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="space-y-5"
          >
            <motion.div
              whileHover={{ y: -1 }}
              transition={{ duration: 0.2 }}
              className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-4 sm:p-6 transition-[border-color,box-shadow] duration-200 hover:border-emerald-500/25 hover:shadow-[0_12px_36px_rgba(16,185,129,0.06)]"
            >
              <motion.div
                initial="hidden"
                animate="visible"
                variants={{
                  hidden: {},
                  visible: { transition: { staggerChildren: 0.045 } },
                }}
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}>
                  <label htmlFor="cl-lender" className={labelCls}>Lender Name</label>
                  <input id="cl-lender" type="text" value={lender} onChange={(e) => setLender(e.target.value)} className={inputCls} required />
                </motion.div>

                <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}>
                  <label htmlFor="cl-product" className={labelCls}>Loan Product Type</label>
                  <input id="cl-product" type="text" value={product} onChange={(e) => setProduct(e.target.value)} className={inputCls} required />
                </motion.div>

                <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}>
                  <label htmlFor="cl-start" className={labelCls}>Loan Start Date</label>
                  <input id="cl-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={`${inputCls} font-mono-code tabular-nums`} required />
                </motion.div>

                <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}>
                  <label htmlFor="cl-close" className={labelCls}>Approx. Closure Date</label>
                  <input id="cl-close" type="date" value={closeDate} onChange={(e) => setCloseDate(e.target.value)} className={`${inputCls} font-mono-code tabular-nums`} required />
                </motion.div>

                <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}>
                  <label htmlFor="cl-borrower" className={labelCls}>Borrower Name (Parent / Relative)</label>
                  <input id="cl-borrower" type="text" value={borrowerName} onChange={(e) => setBorrowerName(e.target.value)} className={inputCls} required />
                </motion.div>

                <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}>
                  <label htmlFor="cl-rel" className={labelCls}>Filer Relationship</label>
                  <select id="cl-rel" value={filerRelationship} onChange={(e) => setFilerRelationship(e.target.value)} className={inputCls}>
                    <option value="Self">Self</option>
                    <option value="Son">Son</option>
                    <option value="Daughter">Daughter</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Authorized Representative">Authorized Representative</option>
                  </select>
                </motion.div>

                <motion.div
                  variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}
                  className="md:col-span-2 pt-1"
                >
                  <span className={labelCls}>Closure Letter / Bank Statement (Optional PDF)</span>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const dropped = e.dataTransfer.files?.[0];
                      if (dropped) setStatementFile(dropped);
                    }}
                    className={`relative overflow-hidden h-28 border border-dashed rounded-xl bg-[#090D16] flex items-center justify-center text-center transition-[border-color,box-shadow,background-color] duration-200 cursor-pointer ${
                      isDragging
                        ? 'border-emerald-400 bg-emerald-500/10 shadow-[0_0_28px_rgba(16,185,129,0.2)]'
                        : statementFile
                          ? 'border-emerald-500/50 shadow-[0_0_20px_rgba(16,185,129,0.1)]'
                          : 'border-slate-400/25 hover:border-emerald-400/60 hover:shadow-[0_0_24px_rgba(16,185,129,0.12)]'
                    }`}
                  >
                    {statementFile && (
                      <motion.div
                        aria-hidden="true"
                        animate={{ y: ['-100%', '350%'] }}
                        transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
                        className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-transparent via-emerald-400/20 to-transparent"
                      />
                    )}
                    <input
                      type="file"
                      accept=".pdf,.csv,.png,.jpg"
                      onChange={(e) => setStatementFile(e.target.files?.[0] || null)}
                      className="hidden"
                      id="closure-file-upload"
                    />
                    <label htmlFor="closure-file-upload" className="relative z-10 cursor-pointer flex flex-col items-center px-4">
                      <motion.div
                        animate={{ y: [0, -4, 0] }}
                        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                      >
                        <Upload className={`h-5 w-5 mb-1.5 ${statementFile ? 'text-emerald-400' : 'text-[#38BDF8]'}`} />
                      </motion.div>
                      <span className="text-xs font-medium text-slate-200">
                        {statementFile ? statementFile.name : 'Click to upload closure document or PDF statement'}
                      </span>
                      <span className="text-xs text-slate-400 mt-0.5">PDF, CSV, PNG, JPG · Max 10MB</span>
                    </label>
                  </div>
                </motion.div>
              </motion.div>

              <div className="mt-6 pt-4 border-t border-slate-400/[0.12] flex justify-end">
                <motion.button
                  type="submit"
                  disabled={loading}
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  className="group relative overflow-hidden h-10 px-5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors duration-150 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-[0_0_20px_rgba(16,185,129,0.22)]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                  />
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {loading ? 'Running Audit...' : 'Run Closed Loan Audit'} <ChevronRight size={15} />
                  </span>
                </motion.button>
              </div>
            </motion.div>
          </motion.form>
        ) : (
          <div className="space-y-6">
            <div className="bg-[#0F1623] border border-slate-400/[0.12] rounded-xl p-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-5 border-b border-slate-400/[0.12]">
                <div>
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <span className="bg-amber-500/15 border border-amber-500/30 text-amber-400 font-mono-code text-[10px] font-semibold px-2.5 py-0.5 rounded-md uppercase">
                      {auditResult?.status}
                    </span>
                    <span className="text-slate-400 text-xs font-mono-code tabular-nums">ID: {auditResult?.loan_id}</span>
                  </div>
                  <h2 className="text-lg font-semibold text-white">{auditResult?.lender_name} — {auditResult?.product_type}</h2>
                  <p className="text-slate-400 text-xs mt-0.5 font-mono-code tabular-nums">
                    Borrower: {auditResult?.borrower_name} · Closed: {auditResult?.closure_date}
                  </p>
                </div>

                <div className="flex items-center gap-5 bg-[#090D16] border border-slate-400/[0.12] px-4 py-2.5 rounded-lg">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">Risk Score</div>
                    <div className="font-mono-code tabular-nums text-lg font-bold text-amber-400">{auditResult?.risk_score}/100</div>
                  </div>
                  <div className="h-7 w-px bg-slate-400/[0.15]" />
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">Potential Relief</div>
                    <div className="font-mono-code tabular-nums text-lg font-bold text-emerald-400">₹{auditResult?.recoverable_amount}</div>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 my-5">
                <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-[0.08em]">Audit Findings</h3>
                {auditResult?.findings.map((finding: string, i: number) => (
                  <div key={i} className="flex items-start gap-2.5 p-3 bg-[#090D16] border border-slate-400/[0.1] rounded-lg">
                    <AlertTriangle className="text-amber-400 shrink-0 mt-0.5" size={14} />
                    <p className="text-xs text-slate-200 leading-relaxed">{finding}</p>
                  </div>
                ))}
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-slate-400/[0.12]">
                <button
                  type="button"
                  onClick={() => setStep('input')}
                  className="h-9 px-4 rounded-lg border border-white/10 bg-[#090D16] hover:border-white/25 text-slate-300 font-medium text-xs transition-colors duration-150 cursor-pointer"
                >
                  ← Edit Details
                </button>
                <button
                  type="button"
                  onClick={() => openGeneratorModal('docs')}
                  className="h-9 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
                >
                  <FileCheck size={14} /> Request NOC & Documents
                </button>
              </div>
            </div>

            {/* 4 Generator Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { key: 'docs' as const, title: 'Request Documents', desc: 'Official NOC, KFS, and ledger request.', icon: FileCheck, cta: 'Generate Request', color: 'text-[#38BDF8]' },
                { key: 'auth' as const, title: 'Authorisation Letter', desc: `Consent letter for ${filerRelationship}.`, icon: FileText, cta: 'Generate Letter', color: 'text-emerald-400' },
                { key: 'complaint' as const, title: 'Draft Complaint', desc: 'GRO and Banking Ombudsman draft.', icon: MessageSquare, cta: 'Draft Complaint', color: 'text-amber-400' },
                { key: 'escalation' as const, title: 'Lender Escalation Levels', desc: 'Customer Care, GRO, PNO & RBI matrix.', icon: Phone, cta: 'View Contacts', color: 'text-[#F43F5E]' },
              ].map((tool) => {
                const Icon = tool.icon;
                return (
                  <div key={tool.key} className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-4 flex flex-col justify-between hover:border-slate-400/30 transition-colors duration-150">
                    <div>
                      <Icon className={`h-5 w-5 mb-2.5 ${tool.color}`} />
                      <h4 className="font-semibold text-white text-xs">{tool.title}</h4>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{tool.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openGeneratorModal(tool.key)}
                      className="mt-4 h-8 w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#090D16] hover:border-[#38BDF8]/50 text-[11px] font-medium text-slate-200 transition-colors duration-150 cursor-pointer"
                    >
                      {tool.cta} <ChevronRight size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Crisp Hairline Modal with AnimatePresence */}
        <AnimatePresence>
          {activeModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveModal(null)}
              className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.97, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 8 }}
                transition={{ duration: 0.18 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-[#0F1623] border border-slate-400/[0.16] rounded-xl max-w-2xl w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto"
              >
                <div className="flex items-center justify-between pb-4 border-b border-slate-400/[0.12] mb-5">
                  <h3 className="text-sm font-semibold text-white">
                    {activeModal === 'docs' && 'Document Request Generator'}
                    {activeModal === 'auth' && 'Authorisation Letter Generator'}
                    {activeModal === 'complaint' && 'Formal Complaint Drafter'}
                    {activeModal === 'escalation' && 'Lender Escalation Matrix'}
                  </h3>
                  <button
                    onClick={() => setActiveModal(null)}
                    className="text-slate-400 hover:text-white p-1.5 rounded-lg border border-white/10 cursor-pointer"
                    aria-label="Close modal"
                  >
                    <X size={15} />
                  </button>
                </div>

                {modalLoading ? (
                  <div className="py-14 text-center space-y-3">
                    <div className="inline-block w-6 h-6 border-2 border-[#38BDF8] border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs text-slate-400 font-mono-code">Generating official document...</p>
                  </div>
                ) : modalResult?.error ? (
                  <div className="p-3.5 bg-[#F43F5E]/10 border border-[#F43F5E]/30 rounded-lg text-[#F43F5E] text-xs">
                    {modalResult.error}
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="bg-[#090D16] border border-slate-400/[0.12] rounded-lg p-4 font-mono-code text-xs text-slate-300 whitespace-pre-wrap max-h-80 overflow-y-auto leading-relaxed">
                      {activeModal === 'escalation' ? (
                        <div className="space-y-2.5">
                          <h4 className="text-xs font-semibold text-white mb-2">Escalation Contacts for {lender}</h4>
                          {[
                            ['Level 1: Customer Care', `support@${lender.toLowerCase().replace(/\s+/g, '')}.com · Toll Free: 1800-425-0000`],
                            ['Level 2: Grievance Redressal Officer (GRO)', `gro@${lender.toLowerCase().replace(/\s+/g, '')}.com · SLA: 7 days`],
                            ['Level 3: Principal Nodal Officer (PNO)', `pno@${lender.toLowerCase().replace(/\s+/g, '')}.com · SLA: 10 days`],
                            ['Level 4: RBI Ombudsman', 'cms.rbi.org.in · Toll Free: 14448'],
                          ].map(([lvl, info]) => (
                            <div key={lvl} className="p-3 bg-[#0F1623] rounded-lg border border-slate-400/[0.12]">
                              <div className="font-semibold text-white">{lvl}</div>
                              <div className="text-slate-400 mt-0.5">{info}</div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        modalResult?.email_body || modalResult?.letter_body || modalResult?.complaint_text || JSON.stringify(modalResult, null, 2)
                      )}
                    </div>

                    <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-400/[0.12]">
                      {activeModal !== 'escalation' && (
                        <button
                          onClick={() => copyToClipboard(modalResult?.email_body || modalResult?.letter_body || modalResult?.complaint_text || '')}
                          className="h-9 px-4 rounded-lg border border-white/10 bg-[#090D16] hover:border-white/25 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                          {copied ? 'Copied' : 'Copy Text'}
                        </button>
                      )}
                      <button
                        onClick={() => setActiveModal(null)}
                        className="h-9 px-5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
