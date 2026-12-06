'use client';

import { useEffect, useMemo, useState } from 'react';
import { FileText, LocateFixed } from 'lucide-react';
import { getCaseDocument, type StoredCase } from '@/lib/db';

type Props = { caseItem: StoredCase; statement: any; verification: any };
type Role = 'supports' | 'contradicts';
type Evidence = { id: string; role: Role; label: string; explanation: string; tx: any; sourceRef: any };

export default function EvidenceReview({ caseItem, statement, verification }: Props) {
  const [documentUrl, setDocumentUrl] = useState('');
  const [activeId, setActiveId] = useState('');
  const transactions: any[] = Array.isArray(statement?.transactions) ? statement.transactions : [];

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    getCaseDocument(caseItem.id).then((blob) => {
      if (!blob) return;
      objectUrl = URL.createObjectURL(blob);
      if (active) setDocumentUrl(objectUrl);
      else URL.revokeObjectURL(objectUrl);
    }).catch(() => { if (active) setDocumentUrl(''); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [caseItem.id]);

  const evidence: Evidence[] = useMemo(() => {
    const provided = Array.isArray(verification?.evidence) ? verification.evidence : (verification?.findings || []).flatMap((finding: any) => (finding.evidence || []).map((item: any) => ({ ...item, rule_id: finding.rule_id, finding_message: finding.message })));
    const resolved = provided.map((item: any, i: number) => {
      const sourceRef = item.source_ref || item.sourceRef || null;
      const tx = transactions.find((row) => sourceRef && (row.source_ref?.raw_snippet && row.source_ref.raw_snippet === sourceRef.raw_snippet || sourceRef.row_index != null && row.source_ref?.row_index === sourceRef.row_index)) || (sourceRef ? transactions.find((row) => row.source_ref?.page != null && row.source_ref.page === sourceRef.page) : null);
      const role = /contradict/i.test(item.role || '') ? 'contradicts' : 'supports';
      return { id: `evidence-${i}`, role, label: item.rule_name || item.code || item.finding_message || 'Finding evidence', explanation: item.description || item.message || item.finding_message || 'Referenced by the verification finding.', tx, sourceRef: sourceRef || tx?.source_ref } as Evidence;
    });
    if (resolved.length) return resolved.filter((item: Evidence) => item.tx || item.sourceRef?.raw_snippet);

    if ((caseItem.verdict || verification?.verdict) === 'WRONGFUL') {
      const success = transactions.find((tx) => /MATCHED_SUCCESS|paid|payment succeeded|mandate success|emi paid/i.test(`${tx.source_ref?.raw_snippet || ''} ${tx.description || ''}`));
      const fee = transactions.find((tx) => /DISPUTED_CHARGE|bounce|fee|charge/i.test(`${tx.source_ref?.raw_snippet || ''} ${tx.description || ''}`));
      const rows: Evidence[] = [];
      if (success) rows.push({ id: 'proof-successful-debit', role: 'supports', label: 'Supporting evidence · EMI debit succeeded', explanation: 'This statement line records the scheduled EMI payment as completed.', tx: success, sourceRef: success.source_ref });
      if (fee) rows.push({ id: 'proof-bounce-fee', role: 'contradicts', label: 'Contradicting evidence · bounce fee recorded', explanation: 'This line shows a bounce fee was charged even though the EMI debit line above is marked successful.', tx: fee, sourceRef: fee.source_ref });
      if (rows.length) return rows;
    }
    return transactions.map((tx, i) => ({ id: `transaction-${i}`, role: /fee|charge|penalty|bounce/i.test(tx.description || '') ? 'supports' : 'contradicts', label: /fee|charge|penalty|bounce/i.test(tx.description || '') ? 'Supporting evidence · charge line' : 'Contradicting evidence · other statement entry', explanation: 'Review this transaction in the context of the verdict.', tx, sourceRef: tx.source_ref }));
  }, [caseItem.verdict, transactions, verification]);

  const OCR_CONFIDENCE_THRESHOLD = 0.75;
  const hasValidConfidence = (item: Evidence) => {
    const conf = item.sourceRef?.ocr_confidence;
    return conf == null || conf >= OCR_CONFIDENCE_THRESHOLD;
  };
  const hasValidRowOrder = (item: Evidence) => {
    return item.sourceRef?.row_order_valid !== false;
  };

  const hasBoxes = evidence.some((item) => {
    const box = item.sourceRef?.bbox;
    return box && Number.isFinite(box.x0) && Number.isFinite(box.y0) && Number.isFinite(box.x1) && Number.isFinite(box.y1) && hasValidConfidence(item) && hasValidRowOrder(item);
  });
  const selected = evidence.find((item) => item.id === activeId);
  const selectedPage = Number(selected?.sourceRef?.page || 1);
  const selectEvidence = (item: Evidence) => {
    setActiveId(item.id);
    const target = hasBoxes && documentUrl ? `statement-box-${item.id}` : `statement-row-${item.id}`;
    requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  };
  const roleStyle = (role: Role) => role === 'supports' ? 'border-emerald-400/45 bg-emerald-400/[.08]' : 'border-rose-400/45 bg-rose-400/[.08]';
  const roleText = (role: Role) => role === 'supports' ? 'text-emerald-200' : 'text-rose-200';

  // Ledger strip fallback: row above, target row, row below
  const targetTx = selected?.tx || evidence[0]?.tx || null;
  const targetIndex = targetTx ? transactions.indexOf(targetTx) : 0;
  const safeTargetIndex = targetIndex >= 0 ? targetIndex : 0;
  const stripStart = Math.max(0, safeTargetIndex - 1);
  const stripEnd = Math.min(transactions.length, safeTargetIndex + 2);
  const stripRows = transactions.slice(stripStart, stripEnd);

  return <section className="mb-8" aria-labelledby="evidence-review-heading">
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-indigo-300">Statement evidence</p><h3 id="evidence-review-heading" className="mt-1 text-lg font-semibold text-white">How the verdict was reached</h3></div><div className="flex gap-3 text-[11px]"><span className="text-emerald-200">■ Supports the finding</span><span className="text-rose-200">■ Contradicts the finding</span></div></div>
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(300px,.85fr)]">
      <div className="min-w-0 rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-4">
        <div className="mb-3 flex items-center justify-between"><h4 className="text-sm font-semibold text-slate-100">Statement</h4><span className="text-[11px] text-slate-500">{documentUrl ? 'Saved on this device' : 'Extracted statement lines'}</span></div>
        {documentUrl && hasBoxes ? <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900" style={{ height: 620 }}>
          <iframe title="Uploaded bank statement" src={`${documentUrl}#page=${selectedPage}`} className="absolute inset-0 size-full bg-white" />
          <div className="pointer-events-none absolute inset-0">
            {evidence.map((item) => {
              const box = item.sourceRef?.bbox;
              if (!box || Number(item.sourceRef?.page || 1) !== selectedPage || !hasValidConfidence(item) || !hasValidRowOrder(item)) return null;
              const normalized = box.normalized !== false;
              const x = normalized ? box.x0 * 100 : box.x0 / 612 * 100;
              const y = normalized ? box.y0 * 100 : box.y0 / 792 * 100;
              const w = normalized ? (box.x1 - box.x0) * 100 : (box.x1 - box.x0) / 612 * 100;
              const h = normalized ? (box.y1 - box.y0) * 100 : (box.y1 - box.y0) / 792 * 100;
              return <div id={`statement-box-${item.id}`} key={item.id} className={`absolute border-4 ${item.role === 'supports' ? 'border-emerald-400 bg-emerald-300/20' : 'border-rose-400 bg-rose-300/20'} ${activeId === item.id ? 'z-10 ring-4 ring-white/60' : ''}`} style={{ left: `${x}%`, top: `${y}%`, width: `${Math.max(w, 2)}%`, height: `${Math.max(h, 2)}%` }}><span className={`absolute -top-7 left-0 whitespace-nowrap rounded px-2 py-1 text-[10px] font-bold text-slate-950 ${item.role === 'supports' ? 'bg-emerald-300' : 'bg-rose-300'}`}>{item.role === 'supports' ? 'SUPPORTS' : 'CONTRADICTS'}</span></div>;
            })}
          </div>
        </div> : <div className="overflow-x-auto rounded-xl border border-slate-800"><div className="bg-slate-900/70 px-3 py-2 border-b border-slate-800 flex items-center justify-between text-[11px] text-slate-400"><span>Ledger strip (row above · target row · row below)</span><span className="rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-300">Verify this line</span></div><table className="w-full min-w-[520px] text-left text-xs"><thead className="bg-slate-900 text-slate-400"><tr><th className="p-3">Date</th><th className="p-3">Description</th><th className="p-3 text-right">Amount</th></tr></thead><tbody>{stripRows.map((tx, index) => {
          const item = evidence.find((finding) => finding.tx === tx);
          const role = item?.role;
          const active = item?.id === activeId;
          const isTarget = tx === targetTx || Boolean(item);
          return <tr id={item ? `statement-row-${item.id}` : undefined} key={`${tx.date}-${index}`} className={`border-t border-slate-800 ${role === 'supports' ? 'bg-emerald-400/[.08]' : role === 'contradicts' ? 'bg-rose-400/[.08]' : ''} ${active ? 'outline outline-2 outline-white/60 outline-offset-[-2px]' : ''}`}><td className="p-3 font-mono text-slate-300">{tx.date}</td><td className="p-3"><div className="flex flex-wrap items-center gap-2"><span className="text-slate-100">{tx.description}</span>{isTarget && <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">Verify this line</span>}</div><div className="mt-1 break-words font-mono text-[11px] text-slate-400">{tx.source_ref?.raw_snippet || 'Statement row'}</div>{role && <span className={`mt-2 inline-block font-semibold ${roleText(role)}`}>{role === 'supports' ? 'Supporting proof' : 'Contradicting evidence'}</span>}</td><td className="p-3 text-right font-mono text-slate-100">₹{Math.abs(Number(tx.amount || 0)).toLocaleString('en-IN')}</td></tr>;
        })}</tbody></table>{stripRows.length === 0 && <p className="p-4 text-xs text-slate-400">No transaction rows were retained. Reopen the statement audit to inspect its source lines.</p>}</div>}
        {documentUrl && !hasBoxes && <a href={documentUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-xs text-indigo-200 underline">Open original PDF in a new tab<FileText size={13}/></a>}
        {documentUrl && hasBoxes && <p className="mt-3 text-[11px] leading-5 text-slate-500">Boxes use the evidence coordinates saved during extraction. For multi-page files, selecting a finding changes the PDF page.</p>}
        {!documentUrl && <p className="mt-3 text-[11px] text-slate-500">No original PDF is saved for this case. Showing the extracted statement table as the evidence fallback.</p>}
      </div>

      <aside className="rounded-2xl border border-slate-800 bg-slate-950 p-4" aria-label="Verdict and evidence">
        <div className="rounded-xl border border-indigo-300/20 bg-indigo-400/[.06] p-4"><p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-200">Verdict</p><p className="mt-1 text-xl font-bold text-white">{caseItem.verdict.replaceAll('_', ' ')}</p><p className="mt-1 text-sm text-emerald-200">Potential recovery: ₹{caseItem.recoverableAmount.toLocaleString('en-IN')}</p><p className="mt-3 text-xs leading-5 text-slate-300">{verification?.reason || verification?.reasons?.join(' ') || 'Review the highlighted statement lines and compare them with your loan terms.'}</p></div>
        <h4 className="mt-4 text-sm font-semibold text-white">Proof lines</h4>
        <div className="mt-2 space-y-2">{evidence.map((item) => <button key={item.id} type="button" onClick={() => selectEvidence(item)} className={`w-full rounded-xl border p-3 text-left transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${roleStyle(item.role)} ${activeId === item.id ? 'ring-2 ring-white/50' : ''}`}>
          <span className={`flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide ${roleText(item.role)}`}><LocateFixed size={13}/>{item.label}</span>
          <span className="mt-2 block text-xs leading-5 text-slate-200">{item.explanation}</span>
          <span className="mt-2 block break-words font-mono text-[11px] text-slate-300">{item.sourceRef?.raw_snippet || item.tx?.source_ref?.raw_snippet || item.tx?.description || 'Finding evidence'}</span>
          {item.sourceRef?.page && <span className="mt-1 block text-[10px] text-slate-500">Page {item.sourceRef.page}{item.sourceRef.bbox ? ' · box available' : ''}</span>}
        </button>)}</div>
        {evidence.length === 0 && <p className="mt-3 rounded-lg border border-amber-400/20 bg-amber-400/[.06] p-3 text-xs leading-5 text-amber-100">No proof lines could be matched to this verdict. Inspect the statement rows before continuing.</p>}
      </aside>
    </div>
  </section>;
}
