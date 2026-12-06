'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  ShieldCheck, ArrowRight, FileSpreadsheet, ShieldAlert, 
  CheckCircle2, Sparkles, Lock, ArrowLeft, Landmark 
} from 'lucide-react';

export default function GetStartedPage() {
  const router = useRouter();
  const [selectedIssue, setSelectedIssue] = useState<'emi' | 'closed' | 'fraud'>('emi');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [amount, setAmount] = useState('5000');
  const [loading, setLoading] = useState(false);

  const handleLaunchAudit = () => {
    setLoading(true);
    setTimeout(() => {
      if (selectedIssue === 'emi') {
        router.push('/app/new?bank=' + encodeURIComponent(bankName) + '&amount=' + amount);
      } else if (selectedIssue === 'closed') {
        router.push('/app/closed-loan?bank=' + encodeURIComponent(bankName));
      } else {
        router.push('/app/fraud');
      }
    }, 600);
  };

  return (
    <div className="min-h-screen bg-[#0B162C] text-slate-100 flex flex-col justify-between relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-b from-[#06B6D4]/15 via-[#6366F1]/10 to-transparent rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="w-full border-b border-white/10 bg-[#0F1D38]/75 backdrop-blur-xl px-6 py-4 flex items-center justify-between z-20">
        <Link href="/" className="flex items-center gap-2.5 text-white font-black text-lg">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#06B6D4] to-[#10B981] flex items-center justify-center text-[#0B162C] shadow-lg shadow-[#06B6D4]/20">
            <ShieldCheck className="w-5 h-5" />
          </div>
          Clear<span className="text-[#06B6D4]">EMI</span> <span className="font-mono-code text-[10px] px-2 py-0.5 rounded-full bg-[#F43F5E]/20 text-rose-200 border border-[#F43F5E]/30">Get Started</span>
        </Link>
        <Link href="/" className="text-sm font-medium text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
      </header>

      {/* Main Container */}
      <main id="main-content" tabIndex={-1} className="flex-1 flex items-center justify-center p-4 sm:p-10 z-10 focus:outline-none">
        <div className="max-w-2xl w-full glass-panel p-6 sm:p-12 rounded-3xl border border-teal-500/20 shadow-2xl relative">
          <div className="absolute -top-3 right-8 px-3 py-1 rounded-full bg-teal-500/10 text-teal-300 border border-teal-500/30 text-xs font-semibold flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> Velora Onboarding Wizard
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-3">
            What financial challenge are you facing?
          </h1>
          <p className="text-slate-400 text-sm mb-8 leading-relaxed">
            Select your scenario below. Our deterministic AI audit engine will analyze your data, calculate exact refunds, and prepare RBI-compliant dispute papers instantly.
          </p>

          {/* Issue Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <button
              type="button"
              aria-pressed={selectedIssue === 'emi'}
              onClick={() => setSelectedIssue('emi')}
              className={`p-5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                selectedIssue === 'emi'
                  ? 'bg-teal-500/15 border-teal-500 text-white shadow-lg shadow-teal-500/20'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <FileSpreadsheet className={`w-6 h-6 mb-3 ${selectedIssue === 'emi' ? 'text-teal-400' : 'text-slate-400'}`} />
              <div>
                <div className="font-bold text-sm mb-1 text-white">Wrongful EMI / Bounce</div>
                <div className="text-xs opacity-80">Debited on time but charged bounce/late fees.</div>
              </div>
            </button>

            <button
              type="button"
              aria-pressed={selectedIssue === 'closed'}
              onClick={() => setSelectedIssue('closed')}
              className={`p-5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                selectedIssue === 'closed'
                  ? 'bg-teal-500/15 border-teal-500 text-white shadow-lg shadow-teal-500/20'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Landmark className={`w-6 h-6 mb-3 ${selectedIssue === 'closed' ? 'text-teal-400' : 'text-slate-400'}`} />
              <div>
                <div className="font-bold text-sm mb-1 text-white">Closed Loan NOC</div>
                <div className="text-xs opacity-80">Loan fully paid but NOC or CIBIL update pending.</div>
              </div>
            </button>

            <button
              type="button"
              aria-pressed={selectedIssue === 'fraud'}
              onClick={() => setSelectedIssue('fraud')}
              className={`p-5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                selectedIssue === 'fraud'
                  ? 'bg-teal-500/15 border-teal-500 text-white shadow-lg shadow-teal-500/20'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <ShieldAlert className={`w-6 h-6 mb-3 ${selectedIssue === 'fraud' ? 'text-teal-400' : 'text-slate-400'}`} />
              <div>
                <div className="font-bold text-sm mb-1 text-white">Fraud / Phishing</div>
                <div className="text-xs opacity-80">Unauthorized UPI debit or suspicious lender link.</div>
              </div>
            </button>
          </div>

          {/* Additional Quick Inputs */}
          {selectedIssue !== 'fraud' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
              <div>
                <label htmlFor="get-started-bank" className="block text-xs font-medium text-slate-300 mb-2">Select Bank / Lender</label>
                <select
                  id="get-started-bank"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:border-teal-400"
                >
                  <option value="HDFC Bank">HDFC Bank</option>
                  <option value="ICICI Bank">ICICI Bank</option>
                  <option value="State Bank of India">State Bank of India</option>
                  <option value="Axis Bank">Axis Bank</option>
                  <option value="Kotak Mahindra">Kotak Mahindra Bank</option>
                  <option value="Bajaj Finserv">Bajaj Finserv</option>
                </select>
              </div>
              <div>
                <label htmlFor="get-started-amount" className="block text-xs font-medium text-slate-300 mb-2">Estimated Amount (₹)</label>
                <input
                  id="get-started-amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:border-teal-400"
                  placeholder="5000"
                />
              </div>
            </div>
          )}

          {/* Action CTA */}
          <button
            type="button"
            disabled={loading}
            onClick={handleLaunchAudit}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-teal-400 via-emerald-400 to-teal-500 text-slate-950 font-extrabold text-base flex items-center justify-center gap-3 shadow-xl shadow-teal-500/25 hover:opacity-95 transition-all transform hover:-translate-y-0.5 disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Launch Velora Audit Workspace</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>

          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Lock className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
            <span>Bank-grade client-side encryption. Your statements never touch external cloud servers.</span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-slate-800/80 bg-slate-900/60 py-4 px-6 text-center text-xs text-slate-400">
        ClearEMI Pro &copy; {new Date().getFullYear()} — Powered by Velora UI & AI Defense Engine
      </footer>
    </div>
  );
}
