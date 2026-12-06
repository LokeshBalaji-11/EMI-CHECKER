import Link from "next/link";
import { Sparkles, ArrowRight, CheckCircle, AlertTriangle } from "lucide-react";

export default function DemoPage() {
  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-[#0B162C] text-slate-100 p-4 sm:p-6 md:p-12 font-sans focus:outline-none">
      <div className="max-w-4xl mx-auto">
        <p className="font-mono-code text-xs uppercase tracking-[0.2em] text-[#06B6D4] mb-2">[ LENDER DEMO ]</p>
        <h1 className="font-display text-4xl font-extrabold uppercase text-white mb-2">Demo Scenarios</h1>
        <p className="text-slate-300 mb-8">Test ClearEMI with seeded synthetic cases simulating real-world EMI discrepancies.</p>

        <div className="space-y-6">
          {[
            { id: "wrongful_bounce", title: "Wrongful EMI Bounce Charge", desc: "Debit succeeded on due date but lender incorrectly levied an ₹800 bounce fee.", verdict: "WRONGFUL", refund: "₹5,000" },
            { id: "excess_charge", title: "Excess Fee Charge", desc: "Late fee charged (₹1,200) exceeds the agreed fee cap of ₹500.", verdict: "EXCESS_CHARGE", refund: "₹826" },
            { id: "legitimate_bounce", title: "Legitimate Bounce", desc: "Insufficient balance on due date resulting in valid bounce fee.", verdict: "LEGITIMATE", refund: "₹0" }
          ].map((s, i) => (
            <div key={i} className="bg-[#0F1D38]/90 border border-white/10 hover:border-[#06B6D4]/40 rounded-2xl p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-semibold text-white">{s.title}</h2>
                  <span className={`font-mono-code text-xs px-2.5 py-0.5 rounded-full font-bold ${s.verdict === 'LEGITIMATE' ? 'bg-[#10B981]/15 text-emerald-300 border border-[#10B981]/30' : 'bg-[#F43F5E]/20 text-rose-200 border border-[#F43F5E]/40'}`}>
                    {s.verdict}
                  </span>
                </div>
                <p className="text-sm text-slate-300 mt-2">{s.desc}</p>
                <p className="text-xs text-slate-400 mt-1 font-mono-code">Expected Refund: <strong className="text-[#10B981]">{s.refund}</strong></p>
              </div>
              <Link href="/app/case/case_1" className="bg-gradient-to-r from-[#06B6D4] to-[#10B981] text-[#0B162C] text-xs font-bold px-5 py-3 rounded-xl transition flex items-center gap-1.5 shadow-lg shadow-[#06B6D4]/20 shrink-0 hover:brightness-110">
                Run Simulation <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
