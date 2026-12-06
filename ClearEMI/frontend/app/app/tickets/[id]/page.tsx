"use client";

import { useEffect, useMemo, useState, Suspense } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Shield, Clock, ArrowRight, Copy, Mail, Calendar, Download, CheckCircle, AlertTriangle, UserCheck, LogOut, Volume2, MessageCircle, Share2 } from 'lucide-react';
import { getCase, StoredCase } from '@/lib/db';
import { api } from '@/lib/api';
import TicketTracking from './ticket-tracking';
import { useI18n } from '@/lib/i18n';

function TicketContent() {
  const params = useParams();
  const id = params.id as string;
  const { lang } = useI18n();
  const [caseItem, setCaseItem] = useState<StoredCase | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  // Editable complaint fields
  const [bankName, setBankName] = useState('HDFC Bank');
  const [disputeType, setDisputeType] = useState('Wrongful EMI Bounce Charge');
  const [refundAmount, setRefundAmount] = useState(800);
  const [escalationDays, setEscalationDays] = useState(7);
  
  // Task 31 Sending state
  const [attestationTrue, setAttestationTrue] = useState(false);
  const [evidenceGrade, setEvidenceGrade] = useState('Strong');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [sendingStatus, setSendingStatus] = useState<string | null>(null);
  const [sendingError, setSendingError] = useState<string | null>(null);
  const [googleScriptReady, setGoogleScriptReady] = useState(false);
  const [sending, setSending] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [contactInfo, setContactInfo] = useState<any | null>(null);
  const [manualContact, setManualContact] = useState(false);
  const [contactSourceUrl, setContactSourceUrl] = useState('');
  const [sourceChecked, setSourceChecked] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [escalationError, setEscalationError] = useState<string | null>(null);
  const [escalationInfo, setEscalationInfo] = useState<any | null>(null);
  const [ticketSentAt, setTicketSentAt] = useState<string | null>(null);
  const [reviewDate, setReviewDate] = useState('');
  const [reviewAccountSuffix, setReviewAccountSuffix] = useState('');
  const [dateConfirmed, setDateConfirmed] = useState(false);
  const [amountConfirmed, setAmountConfirmed] = useState(false);
  const [accountConfirmed, setAccountConfirmed] = useState(false);
  const [fieldSource, setFieldSource] = useState<'ocr' | 'voice' | 'manual'>('manual');

  useEffect(() => {
    let active = true;
    setContactInfo(null);
    setEscalationInfo(null);
    setContactError(null);
    setEscalationError(null);
    setSourceChecked(false);
    api.resolveContact(bankName).then((contact) => {
      if (!active) return;
      setContactInfo(contact);
      setManualContact(Boolean(contact.manual_entry_required));
      setRecipientEmail(contact.grievance_email && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(contact.grievance_email) ? contact.grievance_email : '');
      setContactSourceUrl(contact.source_url || '');
    }).catch((err) => {
      if (active) setContactError(err.message || 'Could not load the curated contact directory.');
    });
    api.escalationDetails({ lender_name: bankName, ticket_id: caseItem?.id || undefined, disputed_amount: refundAmount, issue_description: disputeType }).then((details) => {
      if (active) setEscalationInfo(details);
    }).catch((err) => {
      if (active) setEscalationError(err.message || 'Could not load the current escalation details.');
    });
    return () => { active = false; };
  }, [bankName, refundAmount, disputeType, caseItem?.id]);

  useEffect(() => {
    async function load() {
      try {
        const caseId = id.replace('ticket_', '');
        const found = await getCase(caseId);
        if (found) {
          setCaseItem(found);
          const statement = found.data?.statement || {};
          const txs = Array.isArray(statement.transactions) ? statement.transactions : [];
          const disputed = txs.find((tx: any) => /DISPUTED_CHARGE/.test(tx.source_ref?.raw_snippet || '')) || txs.find((tx: any) => /fee|charge/i.test(tx.description || '')) || txs[0];
          setReviewDate(disputed?.date || '');
          setReviewAccountSuffix(String(found.maskedAccount || statement.account_number_masked || '').replace(/\D/g, '').slice(-4));
          const savedSource = found.data?.captureSource || found.data?.fieldSource || disputed?.source_ref?.source || disputed?.source;
          setFieldSource(savedSource === 'ocr' || savedSource === 'voice' ? savedSource : 'manual');
          setDateConfirmed(false); setAmountConfirmed(false); setAccountConfirmed(false);
          setBankName(found.bankName);
          setRefundAmount(found.recoverableAmount || 800);
          setDisputeType(found.verdict === 'EXCESS_CHARGE' ? 'Excess Fee Charge' : 'Wrongful EMI Bounce Charge');
          if (found.evidenceScore && found.evidenceScore < 50) {
            setEvidenceGrade('Weak');
          } else if (found.evidenceScore && found.evidenceScore < 75) {
            setEvidenceGrade('Moderate');
          } else {
            setEvidenceGrade('Strong');
          }
        } else {
          // Fallback mock case details
          setCaseItem({
            id: caseId,
            bankName: 'HDFC Bank',
            maskedAccount: '******1234',
            verdict: 'WRONGFUL',
            recoverableAmount: 800,
            evidenceScore: 85,
            createdAt: '2026-03-01',
            data: {
              captureSource: 'manual',
              statement: {
                bank_name: 'HDFC Bank',
                account_number_masked: '******1234',
                loans: [{ emi_amount: 5000, due_day: 5, fee_cap: 500, mandate_status: 'ACTIVE', source_ref: { raw_snippet: 'Loan account ending 1234' } }],
                transactions: [{ date: '2026-03-01', amount: -800, description: 'Bounce Fee', balance: 12000, type: 'DEBIT', source_ref: { raw_snippet: '2026-03-01 | NACH bounce fee | -₹800.00 [DISPUTED_CHARGE]' } }]
              }
            }
          });
          setReviewDate('2026-03-01'); setReviewAccountSuffix('1234'); setFieldSource('manual');
          setEvidenceGrade('Strong');
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const statementTransactions = Array.isArray(caseItem?.data?.statement?.transactions) ? caseItem.data.statement.transactions : [];
  const disputedTransaction = statementTransactions.find((tx: any) => /DISPUTED_CHARGE/.test(tx.source_ref?.raw_snippet || '')) || statementTransactions.find((tx: any) => /fee|charge/i.test(tx.description || '')) || statementTransactions[0];
  const statementAmount = disputedTransaction?.amount == null ? null : Math.abs(Number(disputedTransaction.amount));
  const statementLine = String(disputedTransaction?.source_ref?.raw_snippet || 'No matching transaction line was saved with this case.');
  const accountSourceLine = String(caseItem?.data?.statement?.loans?.[0]?.source_ref?.raw_snippet || caseItem?.data?.statement?.source_ref?.raw_snippet || 'Account suffix from the masked account field saved with this case.');
  const maskLongNumbers = (line: string) => line.replace(/\b\d(?:[\d -]{7,}\d)\b/g, (value) => {
    const digits = value.replace(/\D/g, '');
    return digits.length >= 9 ? `••••${digits.slice(-4)}` : value;
  });
  const safeStatementLine = maskLongNumbers(statementLine);
  const safeAccountLine = maskLongNumbers(accountSourceLine);
  const txConfidenceRaw = disputedTransaction?.source_ref?.ocr_confidence ?? disputedTransaction?.ocr_confidence;
  const txConfidence = typeof txConfidenceRaw === 'number' ? txConfidenceRaw : null;
  const lowConfidence = (fieldSource === 'ocr' && (txConfidence === null || txConfidence < 0.7)) || fieldSource === 'voice';
  const amountMismatch = statementAmount !== null && Math.abs(refundAmount - statementAmount) > 0.01;
  const dateMismatch = Boolean(disputedTransaction?.date && reviewDate !== disputedTransaction.date);
  const accountSourceSuffix = String(caseItem?.data?.statement?.account_number_masked || caseItem?.maskedAccount || '').replace(/\D/g, '').slice(-4);
  const accountMismatch = Boolean(accountSourceSuffix && reviewAccountSuffix !== accountSourceSuffix);
  const fieldsConfirmed = amountConfirmed && dateConfirmed && accountConfirmed && !dateMismatch && !accountMismatch && Boolean(reviewDate) && /^\d{4}$/.test(reviewAccountSuffix);
  const speakFields = () => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const dateText = reviewDate ? new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : lang === 'te' ? 'te-IN' : 'en-IN', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${reviewDate}T00:00:00Z`)) : (lang === 'hi' ? 'तारीख उपलब्ध नहीं' : lang === 'te' ? 'తేదీ అందుబాటులో లేదు' : 'date unavailable');
    const amountText = new Intl.NumberFormat(lang === 'hi' ? 'hi-IN' : lang === 'te' ? 'te-IN' : 'en-IN', { style: 'currency', currency: 'INR' }).format(refundAmount);
    const suffixText = reviewAccountSuffix.split('').join(', ');
    const spoken = lang === 'hi' ? `राशि ${amountText}। तारीख ${dateText}। खाता संख्या के अंतिम चार अंक ${suffixText}।` : lang === 'te' ? `మొత్తం ${amountText}. తేదీ ${dateText}. ఖాతా చివరి నాలుగు అంకెలు ${suffixText}.` : `Amount ${amountText}. Date ${dateText}. Account ending in ${suffixText}.`;
    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.lang = lang === 'hi' ? 'hi-IN' : lang === 'te' ? 'te-IN' : 'en-IN'; utterance.rate = 0.72;
    window.speechSynthesis.speak(utterance);
  };

  // Load Google Identity Services. OAuth tokens remain in component memory only.
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => setGoogleScriptReady(true);
    script.onerror = () => setSendingError('Google sign-in could not load. Use the prefilled draft instead.');
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const handleGoogleSignIn = () => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) {
      setSendingError('Google sign-in is not configured. Set NEXT_PUBLIC_GOOGLE_CLIENT_ID in the frontend environment.');
      return;
    }
    if (!googleScriptReady || !(window as any).google?.accounts?.oauth2) {
      setSendingError('Google sign-in is still loading. Please try again in a moment.');
      return;
    }
    const client = (window as any).google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'https://www.googleapis.com/auth/gmail.send',
      callback: (response: any) => {
        if (response.access_token) {
          setAccessToken(response.access_token);
          setSendingError(null);
          setSendingStatus('Signed in with Google (gmail.send scope)');
        } else if (response.error) {
          setSendingError(`Google sign-in failed: ${response.error_description || response.error}`);
        }
      },
    });
    client.requestAccessToken();
  };

  const handleSignOut = () => {
    setAccessToken(null);
    setSendingStatus(null);
  };

  const complaintText = `To: Grievance Redressal Officer, ${bankName}
Subject: Formal Dispute regarding ${disputeType} & Refund Claim of ₹${refundAmount}

Dear Grievance Redressal Officer,

I am writing to formally dispute unauthorized charges levied on my loan account (masked: ${caseItem?.maskedAccount || 'account ending ' + reviewAccountSuffix}).

Details of Disputed Transaction / Fee:
- Dispute Category: ${disputeType}
- Claimed Refund Amount: ₹${refundAmount}
- Transaction Date: ${reviewDate || '[confirm the transaction date]'}

As verified by our financial statement audit, my EMI debit was successfully executed on the due date with active mandate status and sufficient balance. Levying bounce fees or charges exceeding agreed fee caps violates RBI guidelines and banking fair practices code.

Kindly reverse and refund the amount of ₹${refundAmount} within ${escalationDays} working days, failing which this grievance will be escalated to the Banking Ombudsman and Cyber Crime Portal.

Sincerely,
Consumer
`;
  const normalizedDomain = (domain: string) => domain.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  const contactDomains: string[] = (contactInfo?.allowed_domains || []).map((domain: string) => normalizedDomain(domain));
  const emailDomain = recipientEmail.includes('@') ? normalizedDomain(recipientEmail.split('@').pop() || '') : '';
  const recipientValid = /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i.test(recipientEmail);
  const directoryEmailValid = Boolean(contactInfo?.grievance_email && /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i.test(contactInfo.grievance_email));
  let sourceDomain = '';
  try {
    sourceDomain = normalizedDomain(new URL(contactSourceUrl).hostname);
  } catch {
    sourceDomain = '';
  }
  const sourceIsHttps = contactSourceUrl.startsWith('https://') && Boolean(sourceDomain);
  const contactDomainAllowed = contactDomains.length > 0
    ? contactDomains.includes(emailDomain)
    : Boolean(manualContact && sourceDomain && emailDomain === sourceDomain);
  const sourceDomainAllowed = contactDomains.length > 0
    ? contactDomains.includes(sourceDomain)
    : Boolean(manualContact && sourceDomain);
  const isLookalikeDomain = Boolean(emailDomain) && !contactDomainAllowed;
  const contactReady = Boolean(contactInfo && recipientValid && sourceChecked && sourceIsHttps && sourceDomainAllowed && contactDomainAllowed && !contactError);
  const finalEmail = `To: ${recipientEmail || '[enter the official grievance email address below]'}\nSubject: Formal Dispute regarding ${disputeType}\n\n${complaintText.trim()}\n\nEvidence grade: ${evidenceGrade} (${caseItem?.evidenceScore ?? 85}/100).\n${attestationTrue ? 'Attestation: I confirm that the information above is true and accurate to the best of my knowledge.' : 'Attestation: user confirmation is required before sending.'}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(finalEmail);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getEvidencePdf = async () => {
    const stmt = caseItem?.data?.statement || {};
    const ver = caseItem?.data?.verification || {};
    const sc = caseItem?.data?.score || {};
    return api.evidencePack({
      statement: {
        account_number_masked: stmt.account_number_masked || caseItem?.maskedAccount || '******1234',
        bank_name: stmt.bank_name || bankName,
        statement_period_start: stmt.statement_period_start || null,
        statement_period_end: stmt.statement_period_end || null,
        transactions: (stmt.transactions || []).map((tx: any) => ({
          date: tx.date || '2026-03-01',
          amount: Number(tx.amount ?? -800),
          description: tx.description || 'Bounce Fee',
          balance: Number(tx.balance ?? 12000),
          type: tx.type || 'DEBIT',
          source_ref: tx.source_ref || { raw_snippet: tx.description || '' },
        })),
        loans: (stmt.loans || []).map((loan: any) => ({
          emi_amount: Number(loan.emi_amount ?? 5000),
          due_day: Number(loan.due_day ?? 5),
          fee_cap: Number(loan.fee_cap ?? 500),
          mandate_status: loan.mandate_status || 'ACTIVE',
          source_ref: loan.source_ref || { raw_snippet: 'Loan details from case review' },
        })),
        source_ref: stmt.source_ref || { raw_snippet: 'ClearEMI case summary' },
      },
      verification: {
        verdict: ver.verdict || caseItem?.verdict || 'WRONGFUL',
        reasons: ver.reasons || [ver.reason || 'Unauthorized fee'],
        refund_amount: ver.refund_amount ?? ver.recoverable_amount ?? refundAmount,
      },
      score: {
        source_reliability: sc.source_reliability ?? 30,
        corroboration: sc.corroboration ?? 20,
        completeness: sc.completeness ?? 18,
        integrity: sc.integrity ?? 12,
        total: sc.total ?? sc.total_score ?? caseItem?.evidenceScore ?? 85,
        grade: sc.grade || sc.rating || evidenceGrade || 'Moderate',
        allowed_next_action: sc.allowed_next_action || 'Contact the lender through an official channel',
        improvements: sc.improvements || [],
      },
      scheduled_emi: 5000,
      account_balance: 12000,
      disputed_charge: refundAmount,
      institution_type: 'nbfc',
    });
  };

  const handleDownloadPdf = async () => {
    try {
      const blob = await getEvidencePdf();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ClearEMI_Evidence_Pack_${caseItem?.id || 'dispute'}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error(err);
      setSendingError('Failed to download evidence PDF.');
    }
  };

  const handleSharePdf = async () => {
    setSendingError(null);
    try {
      const blob = await getEvidencePdf();
      const fileName = `ClearEMI_Evidence_Pack_${caseItem?.id || 'dispute'}.pdf`;
      const pdfFile = new File([blob], fileName, { type: 'application/pdf' });
      const nav = typeof navigator !== 'undefined' ? navigator : null;
      if (nav && typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [pdfFile] }))) {
        await nav.share({
          title: `ClearEMI Evidence Pack — ${bankName}`,
          text: whatsappSummary,
          files: [pdfFile],
        });
        setSendingStatus('Shared evidence PDF via device share sheet.');
        return;
      }
      // Download fallback when Web Share API (files) is not supported
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setSendingStatus('Web Share not supported on this browser — Evidence PDF downloaded instead.');
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      await handleDownloadPdf();
    }
  };

  const handleSendFromGmail = async () => {
    if (!fieldsConfirmed) {
      setSendingError('Review and confirm the amount, date, and account suffix before sending. Correct any highlighted mismatch first.');
      return;
    }
    if (!accessToken) {
      setSendingError('Sign in with Google before sending.');
      return;
    }
    if (!attestationTrue) {
      setSendingError('You must confirm that this information is true before sending.');
      return;
    }
    if (!sourceChecked) {
      setSendingError('Check the contact source before sending.');
      return;
    }
    if (isLookalikeDomain || !contactReady) {
      setSendingError(isLookalikeDomain ? 'Blocked: this email domain does not match the lender’s curated official domains.' : 'Check the source link and recipient domain before sending.');
      return;
    }
    if (evidenceGrade.toLowerCase() === 'weak' || evidenceGrade.toLowerCase() === 'insufficient') {
      setSendingError('Evidence grade must be Moderate or Strong to send a formal grievance email.');
      return;
    }
    setSendingError(null);
    setSending(true);
    setSendingStatus('Composing email & generating PDF attachment...');

    try {
      const pdfBlob = await getEvidencePdf();
      const pdfBytes = new Uint8Array(await pdfBlob.arrayBuffer());
      let binary = '';
      for (let offset = 0; offset < pdfBytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...pdfBytes.subarray(offset, offset + 0x8000));
      }
      const composeRes = await api.emailCompose({
        to_email: recipientEmail,
        lender_name: bankName,
        contact_source_url: contactSourceUrl,
        contact_source_checked: sourceChecked,
        manual_contact: manualContact,
        recipient_name: `${bankName} Grievance Officer`,
        subject: `Formal Dispute regarding ${disputeType}`,
        body: finalEmail,
        pdf_attachment_bytes: btoa(binary),
        evidence_grade: evidenceGrade,
        attestation_true: attestationTrue,
        ticket_id: caseItem?.id || '8492'
      });

      const { raw_mime_base64url, to, subject } = composeRes;

      setSendingStatus('Sending email via Gmail API...');

      const gmailRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ raw: raw_mime_base64url })
      });

      if (!gmailRes.ok) {
        const errJson = await gmailRes.json().catch(() => ({}));
        throw new Error(errJson.error?.message || `Gmail API error: ${gmailRes.statusText}`);
      }

      setSendingStatus(`Email sent to ${to} with subject "${subject}" and evidence PDF attached.`);
      setTicketSentAt(new Date().toISOString());
      setAccessToken(null);
    } catch (err: any) {
      console.error(err);
      setSendingError(err.message || 'Failed to send email.');
      setSendingStatus(null);
    } finally {
      setSending(false);
    }
  };

  const downloadIcs = (title: string, dateStr: string, description: string) => {
    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//ClearEMI//Reminder//EN
BEGIN:VEVENT
SUMMARY:${title}
DESCRIPTION:${description}
DTSTART:${dateStr.replace(/[-:]/g, '')}T090000Z
DTEND:${dateStr.replace(/[-:]/g, '')}T100000Z
END:VEVENT
END:VCALENDAR`;

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.toLowerCase().replace(/\s+/g, '_')}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const nextEmiDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  if (loading) {
    return <div className="min-h-screen bg-slate-950 text-slate-100 p-12 flex items-center justify-center font-sans">Loading complaint editor...</div>;
  }

  const encodedTo = encodeURIComponent(recipientEmail);
  const encodedSubject = encodeURIComponent(`Formal Dispute regarding ${disputeType}`);
  const encodedBody = encodeURIComponent(finalEmail);
  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodedTo}&su=${encodedSubject}&body=${encodedBody}`;
  const mailtoUrl = `mailto:${encodedTo}?subject=${encodedSubject}&body=${encodedBody}`;

  const last4Digits = (reviewAccountSuffix || accountSourceSuffix || 'XXXX').replace(/\D/g, '').slice(-4) || 'XXXX';
  const maskAnyFullAccountNumbers = (val: string) =>
    val.replace(/\b\d{6,}\b/g, (digits) => `••••${digits.slice(-4)}`);
  const whatsappSummary = maskAnyFullAccountNumbers(
    [
      `ClearEMI Summary (${bankName})`,
      `Verdict: ${caseItem?.verdict || 'WRONGFUL'} (${disputeType})`,
      `Refund Amount: ₹${refundAmount}`,
      `Account: ending in ••••${last4Digits}`,
      `Grievance Email: ${recipientEmail || 'Check official lender site'}`,
      `Next Step: Send formal grievance and escalate to RBI Ombudsman (cms.rbi.org.in) if unresolved within 30 days.`,
    ].join('\n')
  );
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappSummary)}`;

  return (
    <div id="main-content" role="main" className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-12 font-sans">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">Grievance Ticket & Action Plan</span>
            <h1 className="text-3xl font-bold text-white mt-1">Complaint Editor & Gmail Dispatch</h1>
          </div>
          <Link href="/app" className="text-sm text-indigo-400 hover:text-indigo-300 font-medium">
            ← Back to Dashboard
          </Link>
        </div>

        {caseItem && <TicketTracking caseItem={caseItem} disputeType={disputeType} evidenceGrade={evidenceGrade} refundAmount={refundAmount} sentAt={ticketSentAt} attestationTrue={attestationTrue} officialGrievanceEmail={contactInfo?.grievance_email || ''} />}

        {/* Task 31: Google GIS Sign-in & Authentication Status */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Mail className="h-5 w-5 text-indigo-400" /> Gmail Integration (Google Identity Services)
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {accessToken ? 'Signed in with gmail.send scope (token kept in memory only).' : 'Sign in with Google to send directly, or open a prefilled draft without signing in. ClearEMI never reads your inbox.'}
            </p>
          </div>
          <div>
            {accessToken ? (
              <div className="flex items-center gap-3">
                <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-medium">
                  <UserCheck className="h-3.5 w-3.5" /> Signed In (Test User)
                </span>
                <button
                  onClick={handleSignOut}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </button>
              </div>
            ) : (
              <button
                onClick={handleGoogleSignIn}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/20 transition"
              >
                <Mail className="h-4 w-4" /> Sign in with Google (gmail.send)
              </button>
            )}
          </div>
        </div>

        {/* Complaint Editor & Refund Calculation */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">1. Editable Complaint & Evidence Verification</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div>
              <label htmlFor="ticket-bank-name" className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">Bank Name</label>
              <input
                id="ticket-bank-name"
                type="text"
                value={bankName}
                readOnly
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2 text-white text-sm focus:border-indigo-400"
              />
            </div>
            <div>
              <label htmlFor="ticket-refund-amount" className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">Calculated Refund (₹)</label>
              <input
                id="ticket-refund-amount"
                type="number"
                value={refundAmount}
                onChange={(e) => { setRefundAmount(parseFloat(e.target.value) || 0); setAmountConfirmed(false); setSendingError(null); }}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2 text-white text-sm focus:border-indigo-400"
              />
            </div>
            <div>
              <span className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">Evidence Grade</span>
              <div className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2 text-emerald-400 text-sm font-semibold flex items-center gap-2">
                <CheckCircle className="h-4 w-4" aria-hidden="true" /> {evidenceGrade} ({caseItem?.evidenceScore || 85}/100)
              </div>
            </div>
          </div>

          <section aria-labelledby="send-review-heading" className="mb-7 rounded-2xl border border-emerald-300/20 bg-slate-950 p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-emerald-200">Before anything is sent</p><h3 id="send-review-heading" className="mt-1 text-xl font-semibold text-white">Check these statement details</h3></div><button type="button" onClick={speakFields} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-semibold text-slate-100 hover:bg-white/[.06]"><Volume2 size={16}/>Read details slowly</button></div>
            <p className="mt-2 text-xs leading-5 text-slate-400">Read aloud uses your selected app language ({lang === 'hi' ? 'Hindi' : lang === 'te' ? 'Telugu' : 'English'}). Confirm each field below. You can edit a value to match the statement before confirming.</p>
            {lowConfidence && <p role="alert" className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm font-medium text-amber-100">{fieldSource === 'voice' ? 'Voice-entered fields need a careful manual check. Account suffix cannot be trusted from voice alone.' : txConfidence === null ? 'OCR confidence was not recorded. Check each value against the statement line.' : `Low OCR confidence: ${Math.round(txConfidence * 100)}%. Check each value against the statement line.`}</p>}
            <div className="mt-4 space-y-3">
              <div className={`grid gap-4 rounded-xl border p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] ${amountMismatch ? 'border-rose-400/50 bg-rose-400/[.06]' : 'border-white/10 bg-slate-900/60'}`}>
                <div><label htmlFor="review-amount" className="text-xs font-semibold uppercase tracking-wide text-slate-400">Amount to claim</label>{lowConfidence && <p className="mt-1 text-xs font-semibold text-amber-200">Low-confidence {fieldSource === 'voice' ? 'voice' : 'OCR'} field — check line</p>}<div className="mt-1 flex items-baseline gap-1"><span className="text-2xl text-emerald-200">₹</span><input id="review-amount" type="number" min="0" step="0.01" value={refundAmount} onChange={(e) => { setRefundAmount(Number(e.target.value)); setAmountConfirmed(false); setSendingError(null); }} className="w-full min-w-0 bg-transparent text-4xl font-bold tracking-tight text-white outline-none sm:text-5xl"/></div><p className="mt-1 text-xs text-slate-400">Statement comparison: {statementAmount === null ? 'not available' : `₹${statementAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}</p>{amountMismatch && <p role="alert" className="mt-2 text-sm font-semibold text-rose-200">Mismatch: the claim amount differs from this transaction line. Check whether you intended the full transaction amount or only part of it.</p>}<button type="button" disabled={!Number.isFinite(refundAmount) || refundAmount <= 0} onClick={() => { setAmountConfirmed(true); setSendingError(null); }} className={`mt-3 min-h-14 w-full rounded-xl px-5 text-lg font-bold text-white ${amountConfirmed ? 'bg-emerald-800' : 'bg-emerald-600 hover:bg-emerald-500'} disabled:cursor-not-allowed disabled:opacity-40`}>{amountConfirmed ? '✓ Amount confirmed' : amountMismatch ? 'Confirm this amount anyway' : 'Confirm amount'}</button></div>
                <div className="rounded-lg border border-white/10 bg-black/20 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Statement line</p><p className="mt-2 break-words font-mono text-base leading-7 text-slate-200">{safeStatementLine}</p>{amountMismatch && <p className="mt-2 text-xs font-semibold text-rose-200">Check the amount in this line.</p>}</div>
              </div>
              <div className={`grid gap-4 rounded-xl border p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] ${dateMismatch ? 'border-rose-400/50 bg-rose-400/[.06]' : 'border-white/10 bg-slate-900/60'}`}>
                <div><label htmlFor="review-date" className="text-xs font-semibold uppercase tracking-wide text-slate-400">Transaction date</label>{lowConfidence && <p className="mt-1 text-xs font-semibold text-amber-200">Low-confidence {fieldSource === 'voice' ? 'voice' : 'OCR'} field — check line</p>}<input id="review-date" type="date" value={reviewDate} onChange={(e) => { setReviewDate(e.target.value); setDateConfirmed(false); }} className="mt-1 block w-full bg-transparent text-3xl font-bold tracking-tight text-white outline-none [color-scheme:dark] sm:text-4xl"/>{dateMismatch && <p role="alert" className="mt-2 text-sm font-semibold text-rose-200">Mismatch: correct the date to match the statement before confirmation.</p>}<button type="button" disabled={!reviewDate || dateMismatch} onClick={() => { setDateConfirmed(true); setSendingError(null); }} className={`mt-3 min-h-14 w-full rounded-xl px-5 text-lg font-bold text-white ${dateConfirmed ? 'bg-emerald-800' : 'bg-emerald-600 hover:bg-emerald-500'} disabled:cursor-not-allowed disabled:opacity-40`}>{dateConfirmed ? '✓ Date confirmed' : 'Confirm date'}</button></div>
                <div className="rounded-lg border border-white/10 bg-black/20 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Statement line</p><p className="mt-2 break-words font-mono text-base leading-7 text-slate-200">{safeStatementLine}</p></div>
              </div>
              <div className={`grid gap-4 rounded-xl border p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] ${accountMismatch ? 'border-rose-400/50 bg-rose-400/[.06]' : 'border-white/10 bg-slate-900/60'}`}>
                <div><label htmlFor="review-account-suffix" className="text-xs font-semibold uppercase tracking-wide text-slate-400">Account ending in</label>{lowConfidence && <p className="mt-1 text-xs font-semibold text-amber-200">Low-confidence {fieldSource === 'voice' ? 'voice' : 'OCR'} field — check line</p>}<div className="mt-1 flex items-center gap-2"><span className="text-2xl text-slate-400">••••</span><input id="review-account-suffix" inputMode="numeric" autoComplete="off" maxLength={4} value={reviewAccountSuffix} onChange={(e) => { setReviewAccountSuffix(e.target.value.replace(/\D/g, '').slice(0, 4)); setAccountConfirmed(false); }} className="w-40 bg-transparent text-4xl font-bold tracking-[.2em] text-white outline-none sm:text-5xl"/></div>{accountMismatch && <p role="alert" className="mt-2 text-sm font-semibold text-rose-200">Mismatch: re-enter the four digits shown by this case’s masked account.</p>}{fieldSource === 'voice' && <p className="mt-2 text-xs text-amber-200">Re-enter this suffix manually; do not rely on voice recognition.</p>}<button type="button" disabled={!/^\d{4}$/.test(reviewAccountSuffix) || accountMismatch} onClick={() => { setAccountConfirmed(true); setSendingError(null); }} className={`mt-3 min-h-14 w-full rounded-xl px-5 text-lg font-bold text-white ${accountConfirmed ? 'bg-emerald-800' : 'bg-emerald-600 hover:bg-emerald-500'} disabled:cursor-not-allowed disabled:opacity-40`}>{accountConfirmed ? '✓ Account suffix confirmed' : 'Confirm account suffix'}</button></div>
                <div className="rounded-lg border border-white/10 bg-black/20 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Account statement line</p><p className="mt-2 break-words font-mono text-base leading-7 text-slate-200">{safeAccountLine}</p></div>
              </div>
            </div>
            <p className="mt-4 text-xs text-slate-400">Confirmed: {Number(amountConfirmed) + Number(dateConfirmed) + Number(accountConfirmed)} of 3 key fields.</p>
          </section>

          <section className="mb-6 rounded-xl border border-slate-800 bg-slate-950 p-5" aria-labelledby="contact-heading">
            <h3 id="contact-heading" className="text-sm font-semibold text-white">Official grievance contact</h3>
            {contactInfo ? (
              <div className="mt-2 text-xs text-slate-300 space-y-1">
                <p><strong>Directory entry:</strong> {directoryEmailValid ? contactInfo.grievance_email : 'No usable email in the directory; manual entry is required.'}</p>
                <p><strong>Last verified:</strong> {contactInfo.last_verified || 'Not recorded'} · Directory status: {contactInfo.status || 'unverified'}</p>
                {(contactInfo.source_url || contactInfo.fallback_source_url) && (
                  <p><strong>Source:</strong> <a className="text-indigo-300 underline break-all" href={manualContact && contactSourceUrl ? contactSourceUrl : contactInfo.source_url || contactInfo.fallback_source_url} target="_blank" rel="noopener noreferrer">{manualContact && contactSourceUrl ? contactSourceUrl : contactInfo.source_url || contactInfo.fallback_source_url}</a></p>
                )}
                {!!contactInfo.allowed_domains?.length && <p><strong>Allowed lender domains:</strong> {contactInfo.allowed_domains.join(', ')}</p>}
              </div>
            ) : <p className="mt-2 text-xs text-slate-400">Loading the curated directory…</p>}

            {contactInfo?.source_url && <p className="mt-3 text-xs text-amber-300">The directory record is marked “{contactInfo.status}”. Open the source and confirm the address before sending.</p>}
            {contactError && <p className="mt-3 text-xs text-rose-300">{contactError}</p>}

            <label className="mt-4 flex items-start gap-2 text-xs text-slate-300">
              <input type="checkbox" checked={manualContact} onChange={(e) => { setManualContact(e.target.checked); setContactSourceUrl(e.target.checked ? '' : contactInfo?.source_url || ''); setRecipientEmail(e.target.checked ? '' : contactInfo?.grievance_email || ''); setSourceChecked(false); }} className="mt-0.5" />
              <span>Enter a different contact manually</span>
            </label>

            {manualContact && <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">Manual contact: verify the address on the lender’s official website. For a listed lender, only an exact curated domain is accepted. For an unlisted lender, the email domain must exactly match the HTTPS source page domain. Lookalike domains are rejected.</p>}

            <label htmlFor="recipient-email" className="mt-4 block text-xs font-semibold uppercase text-slate-400 mb-1.5">Grievance email address</label>
            <input id="recipient-email" type="email" value={recipientEmail} readOnly={!manualContact} onChange={(e) => { setRecipientEmail(e.target.value); setSourceChecked(false); }} placeholder="official grievance address" className={`w-full bg-slate-900 border rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 ${isLookalikeDomain ? 'border-rose-500' : 'border-slate-800'}`} />
            {recipientEmail && !recipientValid && <p role="alert" className="mt-2 text-xs text-rose-300">Enter a valid email address.</p>}

            {manualContact && <>
              <label htmlFor="contact-source-url" className="mt-3 block text-xs font-semibold uppercase text-slate-400 mb-1.5">Official source page</label>
              <input id="contact-source-url" type="url" value={contactSourceUrl} onChange={(e) => { setContactSourceUrl(e.target.value); setSourceChecked(false); }} placeholder="https://official-lender-domain/..." className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500" />
            </>}

            {isLookalikeDomain && <p role="alert" className="mt-2 text-xs font-semibold text-rose-300">Blocked: “{emailDomain}” does not exactly match an allowed domain for {bankName}.</p>}
            {contactDomains.length === 0 && manualContact && emailDomain && sourceDomain && emailDomain !== sourceDomain && <p role="alert" className="mt-2 text-xs font-semibold text-rose-300">Blocked: manual email and source page domains do not match exactly.</p>}

            <label className="mt-4 flex items-start gap-2 text-xs text-slate-200">
              <input type="checkbox" checked={sourceChecked} disabled={!contactSourceUrl || !sourceIsHttps} onChange={(e) => setSourceChecked(e.target.checked)} className="mt-0.5" />
              <span>I checked this source and confirmed the recipient address.</span>
            </label>
          </section>

          <div className="flex justify-between items-center mb-4">
            <label htmlFor="final-email-preview" className="text-sm font-semibold text-slate-200">Final Email Preview</label>
            <button
              type="button"
              onClick={handleCopy}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2 rounded-xl transition flex items-center gap-1.5 shadow-lg shadow-indigo-600/20"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" /> {copied ? 'Copied!' : 'Copy Complaint'}
            </button>
          </div>
          <textarea
            id="final-email-preview"
            rows={10}
            value={finalEmail}
            onChange={() => {}}
            className="w-full bg-slate-950 border border-slate-700 rounded-xl p-5 text-sm text-slate-200 font-mono leading-relaxed mb-6"
          />

          {/* Attestation Checkbox */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 mb-6 flex items-start gap-3">
            <input
              type="checkbox"
              id="attestation"
              checked={attestationTrue}
              onChange={(e) => setAttestationTrue(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
            />
            <label htmlFor="attestation" className="text-xs text-slate-300 leading-relaxed cursor-pointer">
              <strong className="text-white">User Attestation:</strong> I confirm that this information is true and accurate to the best of my knowledge, and that the financial records and dispute claims attached are legitimate.
            </label>
          </div>

          {sendingError && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" /> {sendingError}
            </div>
          )}

          {sendingStatus && (
            <div role="status" aria-live="polite" aria-busy={sending} className="mb-6 p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-300 text-xs flex items-center gap-2">
              <CheckCircle className="h-4 w-4 shrink-0" /> {sendingStatus}
            </div>
          )}

          <div className="flex flex-wrap gap-4 pt-4 border-t border-slate-800 items-center">
            {accessToken ? (
              <button
                onClick={handleSendFromGmail}
                disabled={sending || !fieldsConfirmed || !attestationTrue || !contactReady || !recipientEmail || ['weak', 'insufficient'].includes(evidenceGrade.toLowerCase())}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-6 py-3 rounded-xl transition flex items-center gap-2 text-sm shadow-lg shadow-emerald-600/20"
              >
                <Mail className="h-4 w-4" /> {sending ? 'Sending…' : 'Send from my Gmail'}
              </button>
            ) : isLookalikeDomain ? (
              <button disabled className="bg-rose-950 text-rose-300 font-semibold px-6 py-3 rounded-xl text-sm cursor-not-allowed border border-rose-800">
                <AlertTriangle className="inline h-4 w-4 mr-2" /> Lookalike address blocked
              </button>
            ) : !fieldsConfirmed || !contactReady || !attestationTrue || ['weak', 'insufficient'].includes(evidenceGrade.toLowerCase()) ? (
              <button disabled className="bg-slate-800 text-slate-400 font-semibold px-6 py-3 rounded-xl text-sm cursor-not-allowed border border-slate-700">
                <Mail className="inline h-4 w-4 mr-2" /> Check source and confirm before opening draft
              </button>
            ) : (
              <>
                <a
                  href={gmailComposeUrl || 'https://mail.google.com/mail/?view=cm&fs=1'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-3 rounded-xl transition flex items-center gap-2 text-sm shadow-lg shadow-indigo-600/20"
                >
                  <Mail className="h-4 w-4" /> Open prefilled draft
                </a>
                <a
                  href={mailtoUrl}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-4 py-3 rounded-xl transition flex items-center gap-2 text-sm border border-slate-700"
                >
                  <Mail className="h-4 w-4 text-sky-400" /> Mailto draft
                </a>
              </>
            )}

            <button
              onClick={handleDownloadPdf}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-5 py-3 rounded-xl transition flex items-center gap-2 text-sm border border-slate-700"
            >
              <Download className="h-4 w-4 text-indigo-400" /> Download Evidence PDF
            </button>

            <button
              type="button"
              onClick={handleSharePdf}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-5 py-3 rounded-xl transition flex items-center gap-2 text-sm border border-slate-700 cursor-pointer"
            >
              <Share2 className="h-4 w-4 text-emerald-400" /> Share Evidence PDF
            </button>

            {fieldsConfirmed && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-6 py-4 rounded-xl transition flex items-center justify-center gap-2.5 text-base shadow-lg shadow-emerald-500/20"
              >
                <MessageCircle className="h-5 w-5" /> Send to a family member on WhatsApp
              </a>
            )}

            {!accessToken && <p className="basis-full text-xs text-slate-400">The draft cannot attach files automatically. Download the evidence PDF and attach it in Gmail before sending.</p>}

            <Link
              href="/app"
              className="text-slate-400 hover:text-slate-200 text-sm font-medium ml-auto"
            >
              Return to Dashboard
            </Link>
          </div>
        </div>

        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-8 mb-8" aria-labelledby="escalation-heading">
          <h2 id="escalation-heading" className="text-xl font-semibold text-white mb-3">Escalation details · RBI Ombudsman Scheme 2026</h2>
          {escalationInfo ? <>
            <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-300">
              <li>First complain to the lender. Allow <strong>{escalationInfo.wait_period_days} days</strong> for a response; if the response is unsatisfactory, you may approach RBI sooner.</li>
              <li>Then file within <strong>{escalationInfo.filing_window_days} days</strong> from the applicable response deadline or the lender’s last communication, whichever is later.</li>
            </ol>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <a className="text-indigo-300 underline" href={escalationInfo.ombudsman_portal_url} target="_blank" rel="noopener noreferrer">Open RBI CMS portal</a>
              <a className="text-indigo-300 underline" href={`mailto:${escalationInfo.ombudsman_email}`}>Email {escalationInfo.ombudsman_email}</a>
            </div>
            <p className="mt-3 text-xs text-slate-400">Last verified: {escalationInfo.last_verified} · <a className="text-indigo-300 underline" href={escalationInfo.source_url} target="_blank" rel="noopener noreferrer">RBI source and scheme details</a></p>
          </> : <p className="text-xs text-slate-400">Loading RBI escalation details…</p>}
          {escalationError && <p role="alert" className="mt-2 text-xs text-amber-300">{escalationError}</p>}
        </section>

        {/* Calendar Reminders (.ics) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8">
          <h2 className="text-xl font-semibold text-white mb-4">2. Download Calendar Reminders (.ics)</h2>
          <p className="text-sm text-slate-400 mb-6">Add crucial dates to Google Calendar or Outlook to track grievance escalation windows.</p>
          <div className="flex flex-wrap gap-4">
            <button
              onClick={() => downloadIcs('Grievance Escalation Window', todayStr, 'Follow up with bank grievance officer or escalate to Banking Ombudsman.')}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-5 py-3 rounded-xl transition flex items-center gap-2 text-sm border border-slate-700"
            >
              <Calendar className="h-4 w-4 text-indigo-400" /> Download Escalation Reminder (.ics)
            </button>
            <button
              onClick={() => downloadIcs('Upcoming EMI Due Date', nextEmiDate, 'Ensure sufficient buffer balance for upcoming EMI auto-debit.')}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-5 py-3 rounded-xl transition flex items-center gap-2 text-sm border border-slate-700"
            >
              <Calendar className="h-4 w-4 text-emerald-400" /> Download Next EMI Reminder (.ics)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TicketPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 text-slate-100 p-12 flex items-center justify-center font-sans">Loading ticket...</div>}>
      <TicketContent />
    </Suspense>
  );
}
