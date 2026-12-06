'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Download, Ticket, Upload } from 'lucide-react';
import {
  exportBackup,
  getAllEvents,
  getAllTickets,
  importBackup,
  type StoredEvent,
  type StoredTicket,
} from '@/lib/db';

export default function TicketsIndexPage() {
  const [tickets, setTickets] = useState<StoredTicket[]>([]);
  const [events, setEvents] = useState<StoredEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [tList, eList] = await Promise.all([getAllTickets(), getAllEvents()]);
      setTickets(tList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setEvents(eList);
    } catch (err: any) {
      setTickets([]);
      setEvents([]);
      setError(err?.message || 'Failed to read tickets from browser IndexedDB.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleExport = async () => {
    const json = await exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clearemi-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Backup exported locally.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice('');
    try {
      const text = await file.text();
      await importBackup(text);
      await loadData();
      setNotice('Backup imported into IndexedDB.');
    } catch (err: any) {
      setError(err?.message || 'Invalid backup file.');
    }
  };

  return (
    <main id="main-content" className="min-h-screen bg-[#090D16] text-slate-100 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="border-b border-slate-400/[0.12] pb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-mono-code text-[11px] text-slate-400 mb-1">Workspace / Tickets (IndexedDB)</div>
            <h1 className="text-xl font-semibold text-white tracking-tight flex items-center gap-2">
              <Ticket className="h-5 w-5 text-[#38BDF8]" /> Local Grievance Tickets
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Stored 100% locally in your browser&apos;s IndexedDB (`tickets` &amp; `events` stores). Zero server-side ticket storage.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="h-9 px-3.5 rounded-lg border border-white/10 bg-[#0F1623] hover:border-[#38BDF8]/50 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={13} /> Export Backup
            </button>
            <label className="h-9 px-3.5 rounded-lg border border-white/10 bg-[#0F1623] hover:border-emerald-500/50 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer">
              <Upload size={13} /> Import Backup
              <input type="file" accept=".json" onChange={handleImport} className="hidden" />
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

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400">Stored Tickets</p>
            <p className="font-mono-code tabular-nums text-xl font-semibold text-white mt-1">{tickets.length}</p>
          </div>
          <div className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400">Timeline Events</p>
            <p className="font-mono-code tabular-nums text-xl font-semibold text-[#38BDF8] mt-1">{events.length}</p>
          </div>
        </div>

        <div className="bg-[#0F1623] border border-slate-400/[0.12] rounded-xl divide-y divide-slate-400/[0.1]">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading tickets from IndexedDB...</div>
          ) : tickets.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-xs text-slate-400">No tickets stored in IndexedDB yet.</p>
              <Link
                href="/app/account-blocked"
                className="inline-flex h-9 px-4 rounded-lg bg-emerald-500 text-slate-950 text-xs font-semibold items-center gap-1.5"
              >
                Create Ticket in Wizard <ArrowRight size={13} />
              </Link>
            </div>
          ) : (
            tickets.map((t) => {
              const ticketEvents = events.filter((ev) => ev.ticketId === t.id);
              return (
                <div key={t.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-5 py-4 gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-medium text-sm text-white">{t.bankName}</span>
                      <span className="font-mono-code text-[10px] px-2 py-0.5 rounded-md border border-[#38BDF8]/30 bg-[#38BDF8]/10 text-[#38BDF8]">
                        {t.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5 font-mono-code tabular-nums">
                      ID: {t.id} · Due: {t.dueDate} · Events: {ticketEvents.length || t.timeline?.length || 1}
                    </p>
                  </div>
                  <Link
                    href={`/app/tickets/${t.caseId || t.id}`}
                    className="h-8 px-3.5 rounded-lg border border-white/10 bg-[#090D16] hover:border-[#38BDF8]/50 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    Open Ticket <ArrowRight size={12} />
                  </Link>
                </div>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
}
