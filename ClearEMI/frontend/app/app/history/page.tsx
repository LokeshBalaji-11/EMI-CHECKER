'use client';

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Download, Search, Upload } from "lucide-react";
import {
  exportBackup,
  getAllCases,
  getAllEvents,
  getAllTickets,
  importBackup,
  type StoredCase,
  type StoredTicket,
} from "@/lib/db";
import { useI18n } from "@/lib/i18n";

export default function HistoryPage() {
  const { t } = useI18n();
  const [cases, setCases] = useState<StoredCase[]>([]);
  const [tickets, setTickets] = useState<StoredTicket[]>([]);
  const [eventCount, setEventCount] = useState(0);
  const [filter, setFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const loadFromIndexedDb = async () => {
    setLoading(true);
    setError(null);
    try {
      const [cList, tList, eList] = await Promise.all([
        getAllCases(),
        getAllTickets(),
        getAllEvents(),
      ]);
      setCases(cList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setTickets(tList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setEventCount(eList.length);
    } catch (err: any) {
      setCases([]);
      setTickets([]);
      setEventCount(0);
      setError(err?.message || "Failed to read history from browser IndexedDB.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFromIndexedDb();
  }, []);

  const handleExportBackup = async () => {
    const json = await exportBackup();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `clearemi-history-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice("Backup file exported from IndexedDB.");
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice("");
    try {
      const text = await file.text();
      await importBackup(text);
      await loadFromIndexedDb();
      setNotice("Backup imported into IndexedDB.");
    } catch (err: any) {
      setError(err?.message || "Invalid backup JSON file.");
    }
  };

  const filteredCases = cases.filter((c) => {
    const matchFilter = filter === "ALL" || c.verdict === filter;
    const matchQuery = c.bankName.toLowerCase().includes(query.toLowerCase());
    return matchFilter && matchQuery;
  });

  const totalRefundable = cases.reduce((sum, c) => sum + (Number(c.recoverableAmount) || 0), 0);
  const avgScore = cases.length
    ? Math.round(cases.reduce((sum, c) => sum + (Number(c.evidenceScore) || 0), 0) / cases.length)
    : 0;

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="border-b border-slate-400/[0.12] pb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-mono-code text-[11px] text-slate-400 mb-1">Workspace / {t('navHistory')} (IndexedDB)</div>
            <h1 className="text-xl font-semibold text-white tracking-tight">{t('historyTitle')}</h1>
            <p className="text-slate-400 text-xs mt-1">{t('historySubtitle')}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportBackup}
              className="h-9 px-3.5 rounded-lg border border-white/10 bg-[#0F1623] hover:border-[#38BDF8]/50 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={13} /> Export Backup
            </button>
            <label className="h-9 px-3.5 rounded-lg border border-white/10 bg-[#0F1623] hover:border-emerald-500/50 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer">
              <Upload size={13} /> Import Backup
              <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
            </label>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-4 py-2.5 text-xs text-[#F43F5E]">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
            {notice}
          </div>
        )}

        {/* KPI Summary Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400">Stored Cases</p>
            <p className="font-mono-code tabular-nums text-xl font-semibold text-white mt-1">{cases.length}</p>
          </div>
          <div className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400">Stored Tickets</p>
            <p className="font-mono-code tabular-nums text-xl font-semibold text-[#38BDF8] mt-1">{tickets.length}</p>
          </div>
          <div className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400">Recoverable</p>
            <p className="font-mono-code tabular-nums text-xl font-semibold text-emerald-400 mt-1">₹{totalRefundable.toLocaleString('en-IN')}</p>
          </div>
          <div className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400">Avg Score · Events</p>
            <p className="font-mono-code tabular-nums text-xl font-semibold text-white mt-1">{avgScore}/100 · {eventCount}</p>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by lender..."
              className="w-full h-10 rounded-lg border border-white/10 bg-[#0F1623] pl-9 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-[#38BDF8]"
            />
          </div>
          <div className="flex flex-wrap gap-1.5 font-mono-code text-[11px]">
            {["ALL", "WRONGFUL", "EXCESS_CHARGE", "LEGITIMATE"].map((pill) => (
              <button
                key={pill}
                type="button"
                onClick={() => setFilter(pill)}
                className={`h-8 rounded-lg px-3 font-medium transition-colors duration-150 cursor-pointer ${
                  filter === pill
                    ? "bg-[#38BDF8] text-[#090D16]"
                    : "border border-white/10 bg-[#0F1623] text-slate-400 hover:text-white"
                }`}
              >
                {pill}
              </button>
            ))}
          </div>
        </div>

        {/* Cases List from IndexedDB */}
        <div className="bg-[#0F1623] border border-slate-400/[0.12] rounded-xl divide-y divide-slate-400/[0.1]">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading history from IndexedDB...</div>
          ) : filteredCases.length === 0 && tickets.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No cases or tickets saved in IndexedDB yet. Start an audit or ticket to see it persisted here.
            </div>
          ) : (
            <>
              {filteredCases.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-5 py-4 gap-4 hover:bg-white/[0.02] transition-colors duration-150"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-medium text-sm text-white">{item.bankName}</span>
                      <span
                        className={`font-mono-code text-[10px] px-2 py-0.5 rounded-md font-semibold border ${
                          item.verdict === 'LEGITIMATE'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : item.verdict === 'WRONGFUL'
                            ? 'bg-[#F43F5E]/10 text-[#F43F5E] border-[#F43F5E]/30'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        {item.verdict}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5 font-mono-code tabular-nums">
                      {item.createdAt.slice(0, 10)} · Score: <strong className="text-[#38BDF8]">{item.evidenceScore} / 100</strong> · Refundable:{' '}
                      <strong className="text-emerald-400">₹{item.recoverableAmount}</strong>
                    </p>
                  </div>
                  <Link
                    href={`/app/case/${item.id}`}
                    className="h-8 px-3.5 rounded-lg border border-white/10 bg-[#090D16] hover:border-[#38BDF8]/50 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150"
                  >
                    {t('viewAudit')} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
              {tickets.map((tk) => (
                <div
                  key={tk.id}
                  className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-5 py-4 gap-4 hover:bg-white/[0.02] transition-colors duration-150"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-medium text-sm text-white">{tk.bankName} (Ticket)</span>
                      <span className="font-mono-code text-[10px] px-2 py-0.5 rounded-md font-semibold border border-[#38BDF8]/30 bg-[#38BDF8]/10 text-[#38BDF8]">
                        {tk.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5 font-mono-code tabular-nums">
                      {tk.createdAt.slice(0, 10)} · ID: {tk.id} · Due: {tk.dueDate}
                    </p>
                  </div>
                  <Link
                    href="/app/tickets"
                    className="h-8 px-3.5 rounded-lg border border-white/10 bg-[#090D16] hover:border-[#38BDF8]/50 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150"
                  >
                    View Ticket <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
