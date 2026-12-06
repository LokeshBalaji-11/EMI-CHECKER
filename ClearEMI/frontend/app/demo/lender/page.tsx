import Link from "next/link";
import { Building2, CheckCircle, ExternalLink, ArrowRight } from "lucide-react";

export default function LenderDirectoryPage() {
  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 md:p-12 font-sans focus:outline-none">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-2">Official Lender Directory</h1>
        <p className="text-slate-400 mb-8">Verified grievance contacts, domains, and escalation channels for major lenders.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { lender: "HDFC Bank", domain: "hdfcbank.com", email: "grievance.redressal@hdfcbank.com", verified: "2026-01-01" },
            { lender: "ICICI Bank", domain: "icicibank.com", email: "head.grievanceredressal@icicibank.com", verified: "2026-01-01" },
            { lender: "State Bank of India", domain: "sbi.co.in", email: "agmcustomer.lhodel@sbi.co.in", verified: "2026-01-01" },
            { lender: "Axis Bank", domain: "axisbank.com", email: "pno.axisbank.com", verified: "2026-01-01" }
          ].map((l, i) => (
            <div key={i} className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start">
                  <h2 className="text-lg font-semibold text-white">{l.lender}</h2>
                  <span className="flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <CheckCircle className="h-3 w-3" /> Verified
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-2">Official Domain: <code className="text-slate-200">{l.domain}</code></p>
                <p className="text-xs text-slate-400 mt-1">Grievance Email: <code className="text-indigo-400">{l.email}</code></p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400">
                <span>Last verified: {l.verified}</span>
                <Link href="/app/tickets/ticket_1" className="text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1">
                  Draft Ticket <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
