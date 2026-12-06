"use client";

import { useEffect, useState, Suspense } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { Shield, AlertTriangle, CheckCircle, ArrowRight, Download, Mail, Calendar, Sparkles } from 'lucide-react';
import { getCase, StoredCase } from '@/lib/db';
import { api } from '@/lib/api';
import EvidenceReview from './evidence-review';

function CaseVerdictContent() {
  const reduceMotion = useReducedMotion();
  const params = useParams();
  const id = params.id as string;
  const [caseItem, setCaseItem] = useState<StoredCase | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const found = await getCase(id);
        if (found) {
          setCaseItem(found);
        } else if (id === 'case_1' || id === 'case_2') {
          // Fallback mock case for demo links
          setCaseItem({
            id: id,
            bankName: id === 'case_1' ? 'HDFC Bank' : 'ICICI Bank',
            maskedAccount: '******1234',
            verdict: 'WRONGFUL',
            recoverableAmount: 5000,
            evidenceScore: 85,
            createdAt: '2026-03-01',
            data: {
              statement: {
                bank_name: 'HDFC Bank',
                account_number_masked: '******1234',
                loans: [{ emi_amount: 5000, due_day: 5, fee_cap: 500, mandate_status: 'ACTIVE', source_ref: { raw_snippet: 'Loan Account #HDFC-9988 authorized for auto-debit on 5th of every month.' } }],
                transactions: [
                  { date: '2023-01-05', amount: -5000, description: 'EMI Paid - Mandate Success', balance: 10000, type: 'DEBIT', source_ref: { raw_snippet: '05-Jan-2023 | UPI/Mandate/HDFC | -₹5,000.00 | Bal: 10,000 [MATCHED_SUCCESS]' } },
                  { date: '2023-01-06', amount: -800, description: 'Bounce Fee Charged', balance: 9200, type: 'DEBIT', source_ref: { raw_snippet: '06-Jan-2023 | Bank Charge: NACH Bounce Fee | -₹800.00 [DISPUTED_CHARGE]' } }
                ]
              },
              verification: {
                verdict: 'WRONGFUL',
                reason: 'Debit succeeded successfully on due date (Jan 5) matching mandate, yet bank incorrectly levied an ₹800 bounce fee on Jan 6.',
                recoverable_amount: 800,
                fee_excess: 300,
                rules_triggered: ['RULE_SUCCESSFUL_DEBIT_BOUNCE', 'RULE_FEE_CAP_EXCEEDED']
              },
              score: {
                total_score: 85,
                breakdown: { statement_clarity: 30, timeline_match: 35, mandate_proof: 20 },
                rating: 'Strong Evidence'
              }
            }
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 p-12 flex items-center justify-center font-sans">
        <p className="text-slate-400">Loading audit verdict...</p>
      </div>
    );
  }

  if (!caseItem) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 p-12 text-center font-sans">
        <h1 className="text-2xl font-bold text-white mb-2">Case Not Found</h1>
        <p className="text-slate-400 mb-6">The requested audit case could not be found in local storage.</p>
        <Link href="/app" className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-semibold">Back to Dashboard</Link>
      </div>
    );
  }

  const { statement, verification, score } = caseItem.data || {};
  const isWrongful = caseItem.verdict === 'WRONGFUL' || caseItem.verdict === 'EXCESS_CHARGE';
  const downloadEvidence = async () => {
    setDownloading(true); setDownloadError('');
    try {
      const normalizedStatement = {
        account_number_masked: statement?.account_number_masked || caseItem.maskedAccount || 'Not provided',
        bank_name: statement?.bank_name || caseItem.bankName,
        statement_period_start: statement?.statement_period_start || null,
        statement_period_end: statement?.statement_period_end || null,
        transactions: (statement?.transactions || []).map((tx: any) => ({ ...tx, source_ref: tx.source_ref || { raw_snippet: tx.description || '' } })),
        loans: (statement?.loans || []).map((loan: any) => ({ ...loan, source_ref: loan.source_ref || { raw_snippet: 'Loan details from case review' } })),
        source_ref: statement?.source_ref || { raw_snippet: 'ClearEMI case summary' },
      };
      const pdf = await api.evidencePack({
        statement: normalizedStatement,
        verification: { verdict: verification?.verdict || caseItem.verdict, reasons: verification?.reasons || [verification?.reason || 'See the case summary for the finding.'], refund_amount: verification?.refund_amount ?? verification?.recoverable_amount ?? caseItem.recoverableAmount },
        score: { source_reliability: score?.source_reliability ?? 30, corroboration: score?.corroboration ?? 20, completeness: score?.completeness ?? 18, integrity: score?.integrity ?? 12, total: score?.total ?? score?.total_score ?? caseItem.evidenceScore, grade: score?.grade || score?.rating || 'Moderate', allowed_next_action: score?.allowed_next_action || 'Contact the lender through an official channel', improvements: score?.improvements || [] },
        disputed_charge: verification?.refund_amount ?? verification?.recoverable_amount ?? caseItem.recoverableAmount,
      });
      const url = URL.createObjectURL(pdf);
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = `ClearEMI_Evidence_Pack_${caseItem.id}.pdf`; anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error: any) { setDownloadError(error?.message || 'Could not prepare the PDF. Please try again.'); }
    finally { setDownloading(false); }
  };

  return (
    <div id="main-content" role="main" className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-12 font-sans">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">Audit Result / Case #{caseItem.id}</span>
            <h1 className="text-3xl font-bold text-white mt-1">{caseItem.bankName} EMI Dispute</h1>
          </div>
          <span className={`px-4 py-1.5 rounded-full text-sm font-bold border ${isWrongful ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
            {caseItem.verdict}
          </span>
        </div>

        {/* Verdict Summary Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 pb-8 border-b border-slate-800">
            <div>
              <p className="text-sm font-medium text-slate-400">Recoverable Refund</p>
              <h3 className="text-3xl font-extrabold text-emerald-400 mt-1">₹{caseItem.recoverableAmount || 800}</h3>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-400">Evidence Strength Score</p>
              <h3 className="text-3xl font-extrabold text-white mt-1">{caseItem.evidenceScore} / 100 <span className="text-xs text-indigo-400 font-normal">({score?.rating || 'Strong'})</span></h3>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-400">Recommended Action</p>
              <h3 className="text-sm font-semibold text-slate-200 mt-2">Proceed with formal grievance filing</h3>
            </div>
          </div>

          <h3 className="text-lg font-semibold text-white mb-4">Plain-Language Audit Findings</h3>
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 mb-8">
            <p className="text-sm text-slate-200 leading-relaxed">
              {verification?.reason || 'The transaction audit detected an unjustified fee charge violating banking guidelines.'}
            </p>
            {verification?.rules_triggered && (
              <div className="mt-4 flex flex-wrap gap-2">
                {verification.rules_triggered.map((rule: string, i: number) => (
                  <span key={i} className="text-xs bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2.5 py-1 rounded-md font-mono">
                    {rule}
                  </span>
                ))}
              </div>
            )}
          </div>

          <EvidenceReview caseItem={caseItem} statement={statement} verification={verification} />

          {/* Evidence Score Breakdown & Raising Tips */}
          <h3 className="text-lg font-semibold text-white mb-4">Evidence Score Breakdown & Recommendations</h3>
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 mb-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-semibold text-slate-300 mb-3">Score Components</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li className="flex justify-between"><span>Statement Clarity:</span> <strong className="text-white">{score?.breakdown?.statement_clarity || 30} / 40</strong></li>
                <li className="flex justify-between"><span>Timeline Match:</span> <strong className="text-white">{score?.breakdown?.timeline_match || 35} / 40</strong></li>
                <li className="flex justify-between"><span>Mandate Proof:</span> <strong className="text-white">{score?.breakdown?.mandate_proof || 20} / 20</strong></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-indigo-400 mb-3 flex items-center gap-1.5"><Sparkles className="h-4 w-4" /> What would raise your score?</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Uploading the official bank PDF statement with digital watermark and attaching the NACH mandate registration receipt would increase evidence score to 98/100.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-4 border-t border-slate-800">
            <Link href={`/app/tickets/ticket_${caseItem.id}`} className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-3 rounded-xl transition flex items-center gap-2 text-sm shadow-lg shadow-indigo-600/20">
              Draft & File Grievance Ticket <ArrowRight className="h-4 w-4" />
            </Link>
            <motion.button type="button" onClick={downloadEvidence} disabled={downloading} whileHover={reduceMotion ? undefined : { y: -3, scale: 1.025, borderColor: 'rgba(45,212,191,.65)' }} whileTap={reduceMotion ? undefined : { scale: 0.97 }} transition={{ type: 'spring', stiffness: 420, damping: 24 }} className="group bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-5 py-3 rounded-xl flex items-center gap-2 text-sm border border-slate-700 shadow-md shadow-black/10 hover:shadow-teal-500/10 disabled:opacity-60">
              <motion.span className="inline-flex" animate={downloading && !reduceMotion ? { y: [0, 4, 0] } : undefined} transition={{ duration: .7, repeat: downloading ? Infinity : 0 }}><Download className="h-4 w-4" /></motion.span>{downloading ? 'Preparing PDF…' : 'Download Evidence Pack (PDF)'}
            </motion.button>
            <button className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-5 py-3 rounded-xl transition flex items-center gap-2 text-sm border border-slate-700">
              <Calendar className="h-4 w-4" /> Add Reminders (.ics)
            </button>
          </div>
          {downloadError && <p role="alert" className="mt-3 text-sm text-rose-300">{downloadError}</p>}
        </div>
      </div>
    </div>
  );
}

export default function CaseVerdictPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 text-slate-100 p-12 flex items-center justify-center font-sans">Loading...</div>}>
      <CaseVerdictContent />
    </Suspense>
  );
}
