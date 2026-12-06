"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, FileText, ArrowRight, Shield, AlertTriangle, CheckCircle, Edit2, Trash2, Plus } from 'lucide-react';
import { api, handleApiError } from '@/lib/api';
import { saveCase } from '@/lib/db';
import { useI18n } from '@/lib/i18n';
import StartGuide from './start-guide';

export default function NewAuditPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statementData, setStatementData] = useState<any | null>(null);
  const [sourceDocument, setSourceDocument] = useState<Blob | null>(null);
  const [smsInput, setSmsInput] = useState('');
  const [activeTab, setActiveTab] = useState<'file' | 'sms'>('file');

  const [editedTransactions, setEditedTransactions] = useState<any[]>([]);
  const [editedLoans, setEditedLoans] = useState<any[]>([]);
  const [bankName, setBankName] = useState('HDFC Bank');
  const [maskedAccount, setMaskedAccount] = useState('******1234');
  const [showAudit, setShowAudit] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError('File exceeds maximum size of 10MB.');
      return;
    }

    const filename = file.name.toLowerCase();
    if (!filename.endsWith('.pdf') && !filename.endsWith('.csv')) {
      setError('Only PDF statements and CSV exports are supported.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await api.extractStatement(file);
      setStatementData(res);
      setSourceDocument(file.type === 'application/pdf' || filename.endsWith('.pdf') ? file : null);
      setBankName(res.bank_name || 'HDFC Bank');
      setMaskedAccount(res.account_number_masked || '******1234');
      setEditedTransactions(res.transactions || []);
      setEditedLoans(res.loans || []);
    } catch (err: any) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSmsSubmit = async () => {
    if (!smsInput.trim()) return;
    setError(null);
    setLoading(true);

    try {
      const res = await api.extractSms('BANK-ALERT', smsInput, new Date().toISOString());
      setSourceDocument(null);
      const amountVal = res.extracted_amount ?? 5000;
      const mockStmt = {
        bank_name: 'SMS Extracted Bank',
        account_number_masked: res.extracted_account_masked || '******9999',
        loans: [{ emi_amount: amountVal, due_day: 5, fee_cap: 500, mandate_status: 'ACTIVE', source_ref: { raw_snippet: smsInput } }],
        transactions: [
          { date: (res.timestamp || new Date().toISOString()).split('T')[0], amount: -amountVal, description: res.reason_narration || 'EMI Debit', balance: 10000, type: 'DEBIT', source_ref: { raw_snippet: smsInput } }
        ]
      };
      setStatementData(mockStmt);
      setBankName(mockStmt.bank_name);
      setMaskedAccount(mockStmt.account_number_masked);
      setEditedTransactions(mockStmt.transactions);
      setEditedLoans(mockStmt.loans);
    } catch (err: any) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndSave = async () => {
    setLoading(true);
    setError(null);
    try {
      const finalStatement = {
        ...statementData,
        bank_name: bankName,
        account_number_masked: maskedAccount,
        transactions: editedTransactions,
        loans: editedLoans,
      };

      const verification = await api.verifyTransaction({
        statement: finalStatement,
        loan_index: 0,
        disputed_transaction_index: 0,
      });

      const score = await api.scoreEvidence({
        statement: finalStatement,
        verification_result: verification,
      });

      const caseId = 'case_' + Date.now();
      await saveCase({
        id: caseId,
        bankName: bankName,
        maskedAccount: maskedAccount,
        verdict: verification.verdict || 'UNKNOWN',
        recoverableAmount: verification.refund_amount ?? verification.total_refund_due ?? 0,
        evidenceScore: score.total || 80,
        createdAt: new Date().toISOString(),
        data: { statement: finalStatement, verification, score, loan_index: 0, disputed_transaction_index: 0, captureSource: activeTab === 'file' ? 'ocr' : 'manual' },
      }, undefined, sourceDocument);

      router.push(`/app/case/${caseId}`);
    } catch (err: any) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  if (!showAudit) return <StartGuide onOpenAudit={() => setShowAudit(true)} />;

  return (
    <div id="main-content" role="main" className="min-h-screen bg-[#0B162C] text-slate-100 p-4 sm:p-8 font-sans">
      <div className="max-w-4xl mx-auto">
        <h1 className="font-display text-4xl font-extrabold uppercase text-white mb-2">{t('newAuditUploadTitle')}</h1>
        <p className="text-slate-300 mb-8 text-sm">{t('newAuditUploadSub')}</p>
        {loading && <p role="status" aria-live="polite" className="mb-5 rounded-xl border border-amber-200/20 bg-amber-200/[.05] p-4 text-sm leading-6 text-amber-100">Working on your request. It may take a little longer on a slow connection. Keep this page open; if the request times out, you can try again.</p>}

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 flex items-center gap-3 text-sm">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!statementData ? (
          <div>
            <div className="flex gap-4 mb-6 border-b border-slate-800 pb-4">
              <button
                onClick={() => setActiveTab('file')}
                className={`font-semibold text-sm pb-2 border-b-2 transition ${activeTab === 'file' ? 'border-indigo-500 text-white' : 'border-transparent text-slate-400 hover:text-slate-200'}`}>
                File Upload (PDF / CSV)
              </button>
              <button
                onClick={() => setActiveTab('sms')}
                className={`font-semibold text-sm pb-2 border-b-2 transition ${activeTab === 'sms' ? 'border-indigo-500 text-white' : 'border-transparent text-slate-400 hover:text-slate-200'}`}>
                SMS Paste
              </button>
            </div>

            {activeTab === 'file' ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 mb-8 text-center border-dashed">
                <div className="mx-auto w-16 h-16 bg-indigo-500/10 text-indigo-400 rounded-2xl flex items-center justify-center mb-4">
                  <Upload className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-semibold text-white">Drag and drop your statement file here</h3>
                <p className="text-xs text-slate-400 mt-1">Supports PDF statements or CSV exports (Max 10MB). Processed securely in-memory.</p>
                <div className="mt-6">
                  <label className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-3 rounded-xl transition cursor-pointer shadow-lg shadow-indigo-600/20 text-sm inline-block">
                    {loading ? 'Extracting...' : 'Browse Files'}
                    <input type="file" className="hidden" accept=".pdf,.csv" onChange={handleFileUpload} disabled={loading} />
                  </label>
                </div>
              </div>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Paste Bank SMS Alerts</h3>
                <textarea
                  rows={5}
                  value={smsInput}
                  onChange={(e) => setSmsInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 transition"
                  placeholder="e.g., Rs. 5000 debited from A/c XX1234 on 05-Jan for HDFC EMI loan..."
                />
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={handleSmsSubmit}
                    disabled={loading}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-3 rounded-xl transition flex items-center gap-2 text-sm shadow-lg shadow-indigo-600/20">
                    {loading ? 'Parsing SMS...' : 'Extract & Review'} <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-xl font-semibold text-white mb-4">Review Extracted Statement & Loan Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Bank Name</label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Masked Account Number</label>
                  <input
                    type="text"
                    value={maskedAccount}
                    onChange={(e) => setMaskedAccount(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white"
                  />
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-white">Transactions ({editedTransactions.length})</h3>
                <button
                  onClick={() => setEditedTransactions([...editedTransactions, { date: '2026-03-01', amount: 0, description: 'New Transaction', type: 'DEBIT' }])}
                  className="text-xs bg-slate-800 hover:bg-slate-700 text-indigo-400 px-3 py-1.5 rounded-lg transition flex items-center gap-1">
                  <Plus className="h-3.5 w-3.5" /> Add Row
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="pb-3 font-medium">Date</th>
                      <th className="pb-3 font-medium">Description</th>
                      <th className="pb-3 font-medium">Amount</th>
                      <th className="pb-3 font-medium">Type</th>
                      <th className="pb-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {editedTransactions.map((tx, idx) => (
                      <tr key={idx}>
                        <td className="py-3">
                          <input
                            type="text"
                            value={tx.date}
                            onChange={(e) => {
                              const next = [...editedTransactions];
                              next[idx].date = e.target.value;
                              setEditedTransactions(next);
                            }}
                            className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-white w-28"
                          />
                        </td>
                        <td className="py-3">
                          <input
                            type="text"
                            value={tx.description}
                            onChange={(e) => {
                              const next = [...editedTransactions];
                              next[idx].description = e.target.value;
                              setEditedTransactions(next);
                            }}
                            className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-white w-full"
                          />
                        </td>
                        <td className="py-3">
                          <input
                            type="number"
                            value={tx.amount}
                            onChange={(e) => {
                              const next = [...editedTransactions];
                              next[idx].amount = parseFloat(e.target.value) || 0;
                              setEditedTransactions(next);
                            }}
                            className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-white w-24"
                          />
                        </td>
                        <td className="py-3">
                          <span className={`text-xs px-2 py-0.5 rounded font-medium ${tx.type === 'DEBIT' ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                            {tx.type}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => {
                              setEditedTransactions(editedTransactions.filter((_, i) => i !== idx));
                            }}
                            className="text-slate-500 hover:text-red-400 transition">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end gap-4">
              <button
                onClick={() => setStatementData(null)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold px-6 py-3 rounded-xl transition text-sm">
                Back / Re-upload
              </button>
              <button
                onClick={handleVerifyAndSave}
                disabled={loading}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-3 rounded-xl transition flex items-center gap-2 text-sm shadow-lg shadow-indigo-600/20">
                {loading ? 'Auditing...' : 'Verify & Run Audit'} <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
