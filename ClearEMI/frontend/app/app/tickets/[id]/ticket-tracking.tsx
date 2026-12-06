'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, Camera, Check, Clipboard, Download, FileText, Mail, MessageCircle, MessageSquareText, RefreshCw, Share2, ShieldCheck, Upload } from 'lucide-react';
import { api, handleApiError } from '@/lib/api';
import { exportBackup, getTicket, importBackup, saveEvent, saveTicket, type StoredCase, type StoredTicket, type TicketTimelineEntry } from '@/lib/db';
import VoiceStep, { ReadAloud } from '@/components/voice-step';
import { useI18n } from '@/lib/i18n';
import GuidedDocumentCapture from '@/components/guided-document-capture';

type NativeDetector = { detect: (source: ImageBitmap) => Promise<Array<{ rawValue: string }>> };
type OCRWindow = Window & { TextDetector?: new () => NativeDetector };
type TrackerProps = { caseItem: StoredCase; disputeType: string; evidenceGrade: string; refundAmount: number; sentAt: string | null; attestationTrue: boolean; officialGrievanceEmail: string };
type TicketStatus = 'Draft' | 'Sent' | 'Awaiting reply' | 'Replied' | 'Escalate' | 'Resolved';
const DAY_MS = 86_400_000;
const statuses: TicketStatus[] = ['Draft', 'Sent', 'Awaiting reply', 'Replied', 'Escalate', 'Resolved'];

function redactForClassification(value: string) {
  return value
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[email removed]')
    .replace(/\b\d[\d -]{8,}\d\b/g, '[number removed]')
    .replace(/\+?\d[\d ()-]{8,}\d/g, '[phone removed]')
    .replace(/\b(otp|pin|password|cvv)\s*[:#-]?\s*[A-Z0-9]{3,}\b/gi, '$1 [removed]');
}

function extractForwardedBody(raw: string) {
  const plainPart = raw.match(/Content-Type:\s*text\/plain[^\r\n]*[\s\S]*?\r?\n\r?\n([\s\S]*?)(?=\r?\n--[^\r\n]+|$)/i);
  let body = plainPart?.[1] || raw.split(/\r?\n\r?\n/).slice(1).join('\n\n') || raw;
  const headerBlock = plainPart?.[0] || raw.slice(0, raw.indexOf('\n\n'));
  if (/Content-Transfer-Encoding:\s*base64/i.test(headerBlock)) {
    try {
      const bytes = Uint8Array.from(atob(body.replace(/\s/g, '')), (char) => char.charCodeAt(0));
      body = new TextDecoder().decode(bytes);
    } catch { /* Keep the original text if an exported message has an unsupported encoding. */ }
  } else {
    body = body.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));
  }
  return body.replace(/<[^>]+>/g, ' ').replace(/[ \t]+/g, ' ').trim();
}

function parseReplyHeaders(raw: string) {
  const headerText = raw.split(/\r?\n\r?\n/, 1)[0] || '';
  const header = (name: string) => headerText.match(new RegExp(`^${name}:\\s*(.+(?:\\r?\\n[ \\t].+)*)`, 'im'))?.[1]?.replace(/\r?\n[ \t]+/g, ' ').trim() || '';
  return { to: header('Reply-To') || header('From'), subject: header('Subject').replace(/^re:\s*/i, ''), messageId: header('Message-ID'), references: header('References') };
}

function requestedDocuments(text: string) {
  if (!/(?:please|kindly|need|require|submit|provide|send|upload|share).{0,100}(?:document|proof|statement|passbook|agreement|sms|message|pan|aadhaar|id\b|invoice|receipt|letter|kfs)/i.test(text)) return [];
  const known = ['Passbook page', 'SMS screenshot', 'Message screenshot', 'Loan agreement', 'Key Facts Statement (KFS)', 'Bank statement', 'Identity proof', 'Proof of address', 'PAN card', 'Aadhaar card', 'Payment receipt', 'Loan statement', 'Salary slip', 'Cancelled cheque', 'Signed form', 'Utility bill', 'Other requested document'];
  const found = known.filter((name) => new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*'), 'i').test(text));
  return found.length ? found : ['Requested document 1', 'Requested document 2'];
}

function encodeMimeFile(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary).match(/.{1,76}/g)?.join('\r\n') || '';
}

function confirmsCompletedRefund(text: string) {
  return /\b(?:we have|has been|was|is now|have)\s+(?:fully\s+)?(?:refunded|credited|reversed)\b/i.test(text)
    || /\b(?:refund|amount)\s+(?:has been|was|is now)\s+(?:credited|refunded|reversed)\b/i.test(text)
    || /\b(?:issue|complaint|ticket)\s+(?:is now |has been )?(?:resolved|closed)\b/i.test(text);
}

function createEvent(status: string, eventType: string, title: string, details?: string): TicketTimelineEntry {
  return { id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`, status, eventType, title, details, createdAt: new Date().toISOString() };
}

function localSummaryPdf(summary: string) {
  const ascii = summary.replace(/₹/g, 'INR ').normalize('NFKD').replace(/[^\x20-\x7e\n]/g, '?');
  const lines = ascii.split('\n').flatMap((line) => {
    const parts = line.match(/.{1,82}(?:\s|$)|.{1,82}/g) || [''];
    return parts.map((part) => part.trim());
  }).slice(0, 38);
  const escape = (line: string) => line.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const stream = `BT\n/F1 11 Tf\n54 756 Td\n16 TL\n${lines.map((line) => `(${escape(line)}) Tj\nT*`).join('\n')}\nET\n`;
  const streamLength = new TextEncoder().encode(stream).length;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${streamLength} >>\nstream\n${stream}endstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(new TextEncoder().encode(pdf).length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = new TextEncoder().encode(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => { pdf += `${String(offset).padStart(10, '0')} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}

export default function TicketTracking({ caseItem, disputeType, evidenceGrade, refundAmount, sentAt, attestationTrue, officialGrievanceEmail }: TrackerProps) {
  const { lang } = useI18n();
  const [ticket, setTicket] = useState<StoredTicket | null>(null);
  const [now, setNow] = useState(Date.now());
  const [guidance, setGuidance] = useState<any>(null);
  const [guidanceLoading, setGuidanceLoading] = useState(false);
  const [guidanceError, setGuidanceError] = useState('');
  const [replyMode, setReplyMode] = useState<'paste' | 'forward' | 'photo'>('paste');
  const [replyText, setReplyText] = useState('');
  const [replySource, setReplySource] = useState('Pasted reply');
  const [replyResult, setReplyResult] = useState<any>(null);
  const [replyError, setReplyError] = useState('');
  const [classifying, setClassifying] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoNotice, setPhotoNotice] = useState('');
  const [replyHeaders, setReplyHeaders] = useState({ to: '', subject: '', messageId: '', references: '' });
  const [documentRequest, setDocumentRequest] = useState<string[]>([]);
  const [documentFiles, setDocumentFiles] = useState<(File | null)[]>([]);
  const [maskedApproved, setMaskedApproved] = useState(false);
  const [replyDraftNotice, setReplyDraftNotice] = useState('');
  const documentPreviews = useMemo(() => documentFiles.map((file) => file ? URL.createObjectURL(file) : null), [documentFiles]);
  const [statementLine, setStatementLine] = useState('');
  const [persistentGranted, setPersistentGranted] = useState<boolean | null>(null);
  const [backupNotice, setBackupNotice] = useState('');
  const [restoreError, setRestoreError] = useState('');
  const [pastedSentEmail, setPastedSentEmail] = useState('');
  const [refundResult, setRefundResult] = useState('');
  const [escalation, setEscalation] = useState<any>(null);
  const [escalationError, setEscalationError] = useState('');
  const [copyNotice, setCopyNotice] = useState('');
  const [sentPropHandled, setSentPropHandled] = useState<string | null>(null);
  const [shareConfirmed, setShareConfirmed] = useState(false);
  const [canSharePdf, setCanSharePdf] = useState(false);
  const [shareNotice, setShareNotice] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (typeof navigator === 'undefined' || typeof File === 'undefined') return;
    try {
      const probe = new File(['%PDF-1.4'], 'share-check.pdf', { type: 'application/pdf' });
      setCanSharePdf(typeof navigator.share === 'function' && Boolean(navigator.canShare?.({ files: [probe] })));
    } catch { setCanSharePdf(false); }
  }, []);
  useEffect(() => () => { if (photoUrl) URL.revokeObjectURL(photoUrl); }, [photoUrl]);
  useEffect(() => () => { documentPreviews.forEach((url) => { if (url) URL.revokeObjectURL(url); }); }, [documentPreviews]);

  useEffect(() => {
    let active = true;
    const ticketId = `ticket_${caseItem.id}`;
    getTicket(ticketId).then(async (existing) => {
      if (!active) return;
      if (existing) {
        const migrated = { ...existing, timeline: existing.timeline || [], evidenceGrade: existing.evidenceGrade || evidenceGrade, disputeType: existing.disputeType || disputeType, refundAmount: existing.refundAmount ?? refundAmount };
        setTicket(migrated);
        if (JSON.stringify(migrated) !== JSON.stringify(existing)) await saveTicket(migrated);
        return;
      }
      const createdAt = new Date().toISOString();
      const initial: StoredTicket = {
        id: ticketId, caseId: caseItem.id, bankName: caseItem.bankName, status: 'Draft', dueDate: '', createdAt, sentAt: null,
        content: '', disputeType, evidenceGrade, refundAmount, lastEventType: 'TICKET_CREATED', timeline: [createEvent('Draft', 'TICKET_CREATED', 'Ticket draft created', 'The timeline is stored in this browser.')],
      };
      await saveTicket(initial);
      if (active) setTicket(initial);
    }).catch((err) => { if (active) setReplyError(handleApiError(err)); });
    return () => { active = false; };
  }, [caseItem.id, caseItem.bankName, disputeType, evidenceGrade, refundAmount]);

  const appendEvents = async (nextStatus: TicketStatus, events: TicketTimelineEntry[], extra: Partial<StoredTicket> = {}) => {
    if (!ticket) return;
    const firstSentEvent = events.find((event) => event.status === 'Sent');
    const newSentAt = ticket.sentAt || sentAt || firstSentEvent?.createdAt || null;
    const dueDate = newSentAt ? new Date(new Date(newSentAt).getTime() + 30 * DAY_MS).toISOString() : ticket.dueDate;
    const nextTicket: StoredTicket = {
      ...ticket, ...extra, status: nextStatus, sentAt: newSentAt, dueDate: dueDate || '',
      lastEventType: events[events.length - 1]?.eventType || ticket.lastEventType,
      timeline: [...(ticket.timeline || []), ...events],
    };
    await saveTicket(nextTicket);
    setTicket(nextTicket);
  };

  const changeStatus = async (status: TicketStatus, eventType: string, title: string, details?: string) => {
    try { await appendEvents(status, [createEvent(status, eventType, title, details)]); }
    catch (err) { setReplyError(handleApiError(err)); }
  };

  useEffect(() => {
    if (!ticket || !sentAt || sentPropHandled === sentAt) return;
    setSentPropHandled(sentAt);
    if (ticket.status === 'Draft') {
      void appendEvents('Sent', [createEvent('Sent', 'TICKET_SENT', 'Complaint sent from Gmail', 'The message was accepted by Gmail.')]).catch((err) => setReplyError(handleApiError(err)));
    }
  }, [sentAt, sentPropHandled, ticket]);

  const sentTime = ticket?.sentAt ? new Date(ticket.sentAt).getTime() : null;
  const dueTime = ticket?.dueDate ? new Date(ticket.dueDate).getTime() : sentTime ? sentTime + 30 * DAY_MS : null;
  const daysRemaining = dueTime === null ? null : Math.ceil((dueTime - now) / DAY_MS);
  const ageDays = sentTime === null ? 0 : Math.max(0, Math.floor((now - sentTime) / DAY_MS));

  useEffect(() => {
    if (!ticket) return;
    let active = true;
    setGuidanceLoading(true); setGuidanceError('');
    api.ticketGuidanceSnapshot({
      ticket_id: ticket.id,
      case_type: ticket.disputeType || disputeType,
      status: ticket.status,
      age_days: ageDays,
      evidence_grade: (ticket.evidenceGrade || evidenceGrade).toLowerCase(),
      attestation_true: attestationTrue,
      last_event_type: ticket.lastEventType || null,
    }).then((result) => { if (active) setGuidance(result); })
      .catch((err) => { if (active) setGuidanceError(handleApiError(err)); })
      .finally(() => { if (active) setGuidanceLoading(false); });
    return () => { active = false; };
  }, [ticket?.id, ticket?.status, ticket?.sentAt, ticket?.lastEventType, ticket?.evidenceGrade, ticket?.disputeType, ageDays, disputeType, evidenceGrade, attestationTrue]);

  const handlePhoto = async (file?: File) => {
    setPhotoNotice(''); setReplyError('');
    if (!file) return;
    setReplySource('Photographed letter');
    if (!file.type.startsWith('image/') || file.size > 8 * 1024 * 1024) { setReplyError('Choose an image smaller than 8 MB.'); return; }
    setPhotoUrl(URL.createObjectURL(file));
    const Detector = (window as OCRWindow).TextDetector;
    if (!Detector) { setPhotoNotice('This browser cannot read the photo locally. Paste a redacted transcription below. The image is not uploaded.'); return; }
    try {
      const bitmap = await createImageBitmap(file);
      const parts = await new Detector().detect(bitmap);
      bitmap.close();
      const extracted = parts.map((part) => part.rawValue.trim()).filter(Boolean).join('\n');
      if (extracted) { setReplyText(extracted); setPhotoNotice('Text read on this device. Review and remove personal details before classifying.'); }
      else setPhotoNotice('No readable text was found. Paste a redacted transcription below.');
    } catch { setPhotoNotice('Text could not be read. Paste a redacted transcription below.'); }
  };

  const handleForwardedEmail = async (file?: File) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setReplyError('Choose an email export smaller than 2 MB.'); return; }
    try { const raw = await file.text(); setReplyText(extractForwardedBody(raw)); setReplyHeaders(parseReplyHeaders(raw)); setReplySource('Forwarded email file'); setReplyError(''); }
    catch { setReplyError('This email export could not be read. Copy and paste its reply text instead.'); }
  };

  const handleClassifyReply = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!ticket || !replyText.trim()) return;
    setClassifying(true); setReplyError(''); setReplyResult(null);
    const originalText = replyText.trim();
    try {
      const classification = await api.classifyReply({ bank_reply_text: redactForClassification(originalText) });
      const category = String(classification.category || 'NEEDS_MORE_INFO').toUpperCase();
      const docs = requestedDocuments(originalText);
      const confirmsResolved = confirmsCompletedRefund(originalText);
      const suggestedStatus: TicketStatus | null = ticket.status === 'Resolved' ? null : category === 'REJECTED' || category === 'ESCALATED' ? 'Escalate' : confirmsResolved ? 'Resolved' : null;
      const replyStatus: TicketStatus = ticket.status === 'Resolved' ? 'Resolved' : 'Replied';
      await appendEvents(replyStatus, [createEvent(replyStatus, 'REPLY_CLASSIFIED', 'Lender reply classified', `Source: ${replySource}. Category: ${category}. Reply text is not saved in the timeline.`)], { lastReplyClassification: category });
      setReplyResult({ category, confidence: classification.confidence, status: replyStatus, suggestedStatus, resolutionReported: confirmsResolved });
      setDocumentRequest(docs); setDocumentFiles(docs.map(() => null)); setMaskedApproved(false); setReplyDraftNotice('');
      setReplyText('');
      setPhotoUrl(''); setPhotoNotice('');
    } catch (err) { setReplyError(handleApiError(err)); }
    finally { setClassifying(false); }
  };

  const openDocumentReplyDraft = async () => {
    setReplyDraftNotice('');
    if (!documentRequest.length || documentFiles.some((file) => !file) || !maskedApproved) return;
    const toAddr = replyHeaders.to || officialGrievanceEmail || 'grievance@lender.example';
    const msgId = replyHeaders.messageId || `<thread-${caseItem.id}@clearemi.local>`;
    try {
      const boundary = `clear-emi-${crypto.randomUUID()}`;
      const subject = `Re: ${replyHeaders.subject || `Documents requested for ${caseItem.bankName}`}`;
      const references = [replyHeaders.references, msgId].filter(Boolean).join(' ');
      const safeBody = `Hello,\r\n\r\nPlease find the requested documents attached. I have reviewed the masked previews before attaching them.\r\n\r\nRegards`;
      const parts = [`To: ${toAddr}`, `Subject: ${subject}`, 'MIME-Version: 1.0', `In-Reply-To: ${msgId}`, `References: ${references}`, `Content-Type: multipart/mixed; boundary="${boundary}"`, '', `--${boundary}`, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: 7bit', '', safeBody];
      for (const file of documentFiles as File[]) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const encodedName = encodeURIComponent(file.name).replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16)}`);
        parts.push(`--${boundary}`, `Content-Type: ${file.type || 'application/octet-stream'}; name*=UTF-8''${encodedName}`, 'Content-Transfer-Encoding: base64', `Content-Disposition: attachment; filename*=UTF-8''${encodedName}`, '', encodeMimeFile(bytes));
      }
      parts.push(`--${boundary}--`, '');
      const blob = new Blob([parts.join('\r\n')], { type: 'message/rfc822' });
      const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `ClearEMI_reply_${caseItem.id}.eml`; link.click(); URL.revokeObjectURL(url);
      setReplyDraftNotice(`A reply email file with ${documentFiles.length} covered attachment${documentFiles.length === 1 ? '' : 's'} and the imported reply headers was created on this device. Open it in your mail app to review the recipient and send. ClearEMI did not send or upload it.`);
      await appendEvents((ticket?.status as TicketStatus) || 'Replied', [createEvent(ticket?.status || 'Replied', 'DOCUMENT_REPLY_DRAFT_CREATED', 'Document reply draft prepared locally', `${documentFiles.length} attachment(s) included after masked-preview approval.`)]);
    } catch { setReplyDraftNotice('Could not prepare the local reply file. Check the selected files and try again.'); }
  };

  const checkStatementLine = async () => {
    setRefundResult('');
    if (!ticket || refundAmount <= 0 || !statementLine.trim()) { setRefundResult('Add the expected amount and one relevant statement line.'); return; }
    const matches = [...statementLine.matchAll(/(?:₹|rs\.?\s*)?([0-9][0-9,]*(?:\.[0-9]{1,2})?)/gi)]
      .map((match) => Number(match[1].replace(/,/g, ''))).filter(Number.isFinite);
    const hasCreditWord = /\b(?:cr|credit(?:ed)?|refund(?:ed)?|reversal|received)\b/i.test(statementLine);
    const exactAmount = matches.some((amount) => Math.abs(amount - refundAmount) <= 0.01);
    if (hasCreditWord && exactAmount) {
      await appendEvents((ticket.status as TicketStatus) || 'Replied', [createEvent(ticket.status, 'REFUND_LINE_MATCHED', 'Possible refund credit found in next statement', `A pasted line contained a credit indicator and matched ₹${refundAmount.toFixed(2)}. Review the original statement to confirm.`)], { refundVerified: true });
      setRefundResult(`Possible credit match found for ₹${refundAmount.toFixed(2)}. Review the statement and confirm with the lender if anything is unclear.`);
      setStatementLine('');
    } else {
      setRefundResult('No exact credit match found in that line. Check the amount and description, or confirm the entry with the lender.');
    }
  };

  const loadEscalationPrefill = async () => {
    setEscalationError(''); setEscalation(null);
    try {
      const result = await api.escalationDetails({ lender_name: caseItem.bankName, ticket_id: caseItem.id, disputed_amount: refundAmount, issue_description: disputeType });
      setEscalation(result);
    } catch (err) { setEscalationError(handleApiError(err)); }
  };

  const copyEscalation = async () => {
    if (!escalation) return;
    try { await navigator.clipboard.writeText(`${escalation.prefilled_subject}\n\n${escalation.prefilled_body}`); setCopyNotice('Escalation prefill copied. Review and edit it before use.'); }
    catch { setCopyNotice('Copy was unavailable. Select the subject and body text manually.'); }
  };

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      navigator.storage.persist().then((granted) => setPersistentGranted(granted)).catch(() => setPersistentGranted(false));
    }
  }, []);

  const timeline = useMemo(() => ticket?.timeline || [], [ticket?.timeline]);
  const lastFour = (caseItem.maskedAccount || '').replace(/\D/g, '').slice(-4);
  const nextAction = String(guidance?.next_best_action || 'Review the ticket details with someone you trust.').replace(/[\r\n]+/g, ' ').trim().slice(0, 240);
  const shareSummary = useMemo(() => [
    'ClearEMI ticket update',
    `Verdict: ${caseItem.verdict}`,
    `Refund amount: ₹${refundAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
    `Grievance email: ${officialGrievanceEmail || 'Not listed in the directory'}`,
    `Next step: ${nextAction}`,
    `Account ending: ${lastFour || 'Not available'}`,
  ].join('\n'), [caseItem.verdict, refundAmount, officialGrievanceEmail, nextAction, lastFour]);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareSummary)}`;

  useEffect(() => { setShareConfirmed(false); setShareNotice(''); }, [shareSummary]);

  const downloadLocalSummaryPdf = () => {
    const url = URL.createObjectURL(localSummaryPdf(shareSummary));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `ClearEMI-ticket-summary-${lastFour || 'case'}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setShareNotice('PDF created and downloaded on this device.');
  };

  const shareLocalSummaryPdf = async () => {
    if (!shareConfirmed) return;
    const file = new File([localSummaryPdf(shareSummary)], `ClearEMI-ticket-summary-${lastFour || 'case'}.pdf`, { type: 'application/pdf' });
    if (!navigator.canShare?.({ files: [file] }) || !navigator.share) {
      downloadLocalSummaryPdf();
      return;
    }
    try {
      await navigator.share({ files: [file], title: 'ClearEMI ticket summary', text: 'Ticket summary — review before sharing.' });
      setShareNotice('Share sheet opened. Choose the recipient and review before sending.');
    } catch (error) {
      if ((error as DOMException)?.name !== 'AbortError') setShareNotice('Could not open the share sheet. Use Download PDF instead.');
    }
  };
  const downloadBackupCaseJson = async () => {
    setRestoreError('');
    try {
      if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
        const granted = await navigator.storage.persist().catch(() => false);
        setPersistentGranted(granted);
      }
      const json = await exportBackup();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ClearEMI-backup-${caseItem.id}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupNotice('Backup case file (JSON) downloaded. Also download the masked PDF below.');
    } catch (err: any) {
      setRestoreError(err?.message || 'Could not export backup file.');
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreError('');
    setBackupNotice('');
    try {
      const text = await file.text();
      await importBackup(text);
      const targetTicketId = `ticket_${caseItem.id}`;
      const restored = await getTicket(targetTicketId);
      if (restored) {
        setTicket(restored);
      } else {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed.tickets) && parsed.tickets.length > 0) {
          const first = parsed.tickets[0];
          const normalized = { ...first, id: targetTicketId, caseId: caseItem.id };
          await saveTicket(normalized);
          setTicket(normalized);
        }
      }
      setBackupNotice('Ticket and 30-day countdown restored from backup file.');
    } catch (err: any) {
      setRestoreError(err?.message || 'Invalid backup file.');
    }
  };

  const handleRestoreFromSentEmail = async () => {
    setRestoreError('');
    setBackupNotice('');
    const raw = pastedSentEmail.trim();
    if (!raw) {
      setRestoreError('Paste your sent email text first.');
      return;
    }
    const refMatch = raw.match(/(?:Ticket\s*ID|Reference|Case\s*#?)\s*[:#-]?\s*([A-Za-z0-9_-]{3,40})/i);
    const dateMatch = raw.match(/(?:Sent|Date|Transaction Date)\s*[:#-]?\s*(\d{4}-\d{2}-\d{2})/i);
    const amountMatch = raw.match(/(?:Refund|Claimed Refund Amount|Amount)\s*[:#-]?\s*(?:₹|INR\s*)?([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i);

    const parsedSentDate = dateMatch ? new Date(`${dateMatch[1]}T09:00:00.000Z`) : new Date();
    const sentIso = Number.isNaN(parsedSentDate.getTime()) ? new Date().toISOString() : parsedSentDate.toISOString();
    const dueIso = new Date(new Date(sentIso).getTime() + 30 * DAY_MS).toISOString().slice(0, 10);
    const parsedRefund = amountMatch ? Number(amountMatch[1].replace(/,/g, '')) : refundAmount;
    const refTag = refMatch?.[1] || caseItem.id;

    const targetTicketId = `ticket_${caseItem.id}`;
    const rebuilt: StoredTicket = {
      id: targetTicketId,
      caseId: caseItem.id,
      bankName: caseItem.bankName,
      status: 'Sent',
      dueDate: dueIso,
      createdAt: sentIso,
      sentAt: sentIso,
      content: raw,
      disputeType,
      evidenceGrade,
      refundAmount: parsedRefund,
      lastEventType: 'RESTORED_FROM_SENT_EMAIL',
      timeline: [
        createEvent('Draft', 'CASE_RESTORED', 'Ticket initialized from sent email', `Reference tag: ${refTag}`),
        createEvent('Sent', 'TICKET_SENT_RESTORED', 'Sent email restored into local timeline', `Sent date: ${sentIso.slice(0, 10)} · Countdown due ${dueIso}`),
      ],
    };

    try {
      await saveTicket(rebuilt);
      await saveEvent({ ...rebuilt.timeline![1], ticketId: targetTicketId });
      setTicket(rebuilt);
      setPastedSentEmail('');
      setBackupNotice(`Restored ticket (${refTag}) and 30-day countdown from pasted sent email.`);
    } catch (err: any) {
      setRestoreError(err?.message || 'Could not restore ticket from pasted email.');
    }
  };

  const panel = 'rounded-2xl border border-slate-800 bg-slate-900 p-6';
  const button = 'inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <section className={`${panel} mb-8`} aria-labelledby="ticket-timeline-heading">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><span className="text-xs font-semibold uppercase tracking-wider text-indigo-300">Local ticket timeline</span><h2 id="ticket-timeline-heading" className="mt-1 text-xl font-semibold text-white">Track the reply and next step</h2><p className="mt-2 text-xs text-slate-400">Status and timeline stay in this browser’s IndexedDB. Reply text and photos are not kept in the timeline.</p></div>
        <span className="rounded-full border border-indigo-400/20 bg-indigo-400/10 px-3 py-1.5 text-xs font-semibold text-indigo-200">{ticket?.status || 'Loading…'}</span>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.05fr_.95fr]">
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><ClockIcon/>30-day reply countdown</h3>
          {ticket?.sentAt && daysRemaining !== null ? <><p className="mt-2 text-2xl font-semibold text-slate-100">{ticket.status === 'Resolved' ? 'Reply marked resolved' : ticket.status === 'Replied' ? 'Reply received · review next' : daysRemaining >= 0 ? `${daysRemaining} days remaining` : `${Math.abs(daysRemaining)} days past 30`}</p><p className="mt-1 text-xs text-slate-400">Sent {new Date(ticket.sentAt).toLocaleDateString()}{ticket.status === 'Resolved' || ticket.status === 'Replied' ? '' : ` · tracking reminder through ${dueTime ? new Date(dueTime).toLocaleDateString() : '—'}`}</p></> : <p className="mt-2 text-sm text-slate-400">The countdown starts when the ticket is marked Sent.</p>}
          <p className="mt-3 text-xs leading-5 text-slate-400">This is a reminder, not a decision about eligibility. Review official guidance and consider asking someone you trust before escalating.</p>
          {!ticket ? <p className="mt-3 text-xs text-slate-400">Preparing the local ticket…</p> : ticket.status === 'Draft' ? <button className={`${button} mt-4`} onClick={() => void changeStatus('Sent', 'TICKET_SENT_MANUALLY', 'Marked as sent', 'Marked manually after using a prefilled email draft.')}>Mark ticket as sent<Mail size={15}/></button> : ticket.status === 'Sent' ? <button className={`${button} mt-4`} onClick={() => void changeStatus('Awaiting reply', 'AWAITING_REPLY', 'Waiting for a lender reply')}>Start waiting for reply<ArrowRight size={15}/></button> : null}
          {ticket?.status === 'Awaiting reply' && daysRemaining !== null && daysRemaining <= 0 && <button className={`${button} mt-4 border-amber-500/30 text-amber-100`} onClick={() => void changeStatus('Escalate', 'ESCALATION_REVIEW', 'Escalation marked for review', 'The 30-day reminder elapsed. This only updates the local tracker; it does not submit a complaint.')}>Mark escalation for review<ArrowRight size={15}/></button>}
        </div>

        <div className="rounded-xl border border-emerald-300/15 bg-emerald-300/[0.04] p-4" aria-live="polite">
          <h3 className="text-sm font-semibold text-white">Do this next</h3>
          {guidanceLoading && <p className="mt-3 text-sm text-slate-400">Updating guidance from your ticket snapshot…</p>}
          {guidance && <><p className="mt-3 text-base font-medium text-emerald-100">{guidance.next_best_action}</p><p className="mt-2 text-xs leading-5 text-slate-400">{guidance.rationale}</p></>}
          {guidance?.next_best_action && <div className="mt-3"><ReadAloud text={lang === 'hi' ? `अगला कदम: ${guidance.next_best_action}` : lang === 'te' ? `తదుపరి చర్య: ${guidance.next_best_action}` : `Do this next: ${guidance.next_best_action}`} label={lang === 'hi' ? 'अगला कदम सुनें' : lang === 'te' ? 'తదుపరి చర్య వినండి' : 'Listen to Do this next'}/></div>}
          {guidanceError && <p role="alert" className="mt-3 text-xs text-amber-300">Could not load guidance: {guidanceError}</p>}
          <button className={`${button} mt-4`} onClick={() => ticket && api.ticketGuidanceSnapshot({ ticket_id: ticket.id, case_type: ticket.disputeType || disputeType, status: ticket.status, age_days: ageDays, evidence_grade: (ticket.evidenceGrade || evidenceGrade).toLowerCase(), attestation_true: attestationTrue, last_event_type: ticket.lastEventType || null }).then(setGuidance).catch((err) => setGuidanceError(handleApiError(err)))} disabled={!ticket || guidanceLoading}><RefreshCw size={14}/>Refresh guidance</button>
        </div>
      </div>

      <div tabIndex={0} role="region" aria-label="Ticket status timeline" className="mt-5 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-4">
        <ol className="flex min-w-[680px] items-center gap-2">{statuses.map((status, index) => {
          const completed = Boolean(ticket && (ticket.status === status || timeline.some((event) => event.status === status)));
          return <li key={status} className="flex flex-1 items-center gap-2"><div className={`grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold ${completed ? 'border-indigo-300/40 bg-indigo-400/15 text-indigo-200' : 'border-slate-700 text-slate-400'}`}>{index + 1}</div><span className={`text-xs ${completed ? 'text-slate-200' : 'text-slate-400'}`}>{status}</span>{index < statuses.length - 1 && <span aria-hidden className="h-px flex-1 bg-slate-800"/>}</li>;
        })}</ol>
        <div className="mt-4 space-y-3 border-t border-slate-800 pt-4">{timeline.map((event) => <div key={event.id} className="flex gap-3"><span className="mt-1.5 size-2 shrink-0 rounded-full bg-indigo-300"/><div><p className="text-sm font-medium text-slate-200">{event.title} <span className="text-xs text-slate-400">· {event.status}</span></p>{event.details && <p className="mt-1 text-xs text-slate-300">{event.details}</p>}<time className="mt-1 block text-xs text-slate-400">{new Date(event.createdAt).toLocaleString()}</time></div></div>)}</div>
      </div>

      <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950 p-5">
        <div className="flex items-start gap-3"><MessageSquareText className="mt-0.5 size-5 shrink-0 text-indigo-300"/><div><h3 className="text-sm font-semibold text-white">Add a lender reply</h3><p className="mt-1 text-xs leading-5 text-slate-400">Paste the relevant paragraph, import a forwarded .eml/.txt file, or photograph a letter. Only redacted text is sent for classification; the original reply is not saved in the timeline.</p></div></div>
        <div className="mt-4 flex flex-wrap gap-2">{([['paste', 'Paste reply'], ['forward', 'Forwarded email'], ['photo', 'Photograph letter']] as const).map(([mode, label]) => <button key={mode} type="button" onClick={() => { setReplyMode(mode); setReplyError(''); if (mode === 'paste') setReplySource('Pasted reply'); }} className={`rounded-lg px-3 py-2 text-xs font-semibold ${replyMode === mode ? 'bg-indigo-500/20 text-indigo-100' : 'bg-slate-900 text-slate-400 hover:text-slate-200'}`}>{label}</button>)}</div>
        {replyMode === 'forward' && <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-indigo-200"><Upload size={16}/>Choose a forwarded email export (.eml or .txt)<input type="file" accept=".eml,.txt,message/rfc822,text/plain" className="sr-only" onChange={(event) => void handleForwardedEmail(event.target.files?.[0])}/></label>}
        {replyMode === 'photo' && <><label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-indigo-200"><Camera size={16}/>Take or choose a letter photo<input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(event) => void handlePhoto(event.target.files?.[0])}/></label>{photoUrl && <img src={photoUrl} alt="Letter photo read locally" className="mt-3 max-h-56 rounded-lg border border-slate-800 object-contain"/>}{photoNotice && <p className="mt-2 text-xs text-slate-400">{photoNotice}</p>}</>}
        <form onSubmit={handleClassifyReply}>
          <div className="mt-4"><VoiceStep prompt={lang === 'hi' ? 'जवाब बोलें या टाइप करें। निजी विवरण हटाएँ।' : lang === 'te' ? 'సమాధానాన్ని చెప్పండి లేదా టైప్ చేయండి. వ్యక్తిగత వివరాలను తొలగించండి.' : 'Speak or type the relevant reply. Remove personal details first.'} value={replyText} onChange={setReplyText} placeholder="Paste or type the redacted reply. Do not say or include security codes." readText={lang === 'hi' ? 'जवाब का केवल ज़रूरी हिस्सा जोड़ें। खाते की जानकारी और सुरक्षा कोड शामिल न करें।' : lang === 'te' ? 'సమాధానంలో అవసరమైన భాగాన్ని మాత్రమే జోడించండి. ఖాతా వివరాలు లేదా భద్రతా కోడ్‌లు చేర్చవద్దు.' : 'Add only the relevant reply text. Leave out account details and security codes.'} readLabel={lang === 'hi' ? 'निर्देश सुनें' : lang === 'te' ? 'సూచనలు వినండి' : 'Hear instructions'}/></div>
          <p className="mt-2 text-[11px] leading-5 text-amber-200/80"><ShieldCheck className="mr-1 inline size-3.5"/>Never say a one-time code, PIN or password. A trusted adult can review the reply with you.</p>
          {replyError && <p role="alert" className="mt-3 text-xs text-rose-300">{replyError}</p>}
          <button disabled={classifying || !replyText.trim() || !ticket} className={`${button} mt-4`}><FileText size={15}/>{classifying ? 'Classifying reply…' : 'Classify reply and update timeline'}<ArrowRight size={15}/></button>
        </form>
        {replyResult && <div role="status" className="mt-4 rounded-xl border border-indigo-400/20 bg-indigo-400/[0.06] p-4"><p className="text-sm font-semibold text-indigo-100">Reply category: {replyResult.category.replaceAll('_', ' ')}</p><p className="mt-1 text-xs leading-5 text-slate-300">Timeline updated to Replied. {replyResult.resolutionReported ? 'The reply appears to report a completed refund or closure. Review it with someone you trust, then confirm the tracker status if it is complete.' : replyResult.suggestedStatus === 'Escalate' ? 'The reply may need further review. Consider checking the source with someone you trust.' : 'Review the original reply and the next step with someone you trust before acting.'}</p><div className="mt-3"><ReadAloud text={lang === 'hi' ? `जवाब की श्रेणी: ${replyResult.category.replaceAll('_', ' ')}। टाइमलाइन में जवाब जोड़ा गया है। इसे किसी भरोसेमंद व्यक्ति के साथ पढ़ें।` : lang === 'te' ? `సమాధాన వర్గం: ${replyResult.category.replaceAll('_', ' ')}. టైమ్‌లైన్ నవీకరించబడింది. నమ్మకమైన వ్యక్తితో కలిసి సమీక్షించండి.` : `Reply category: ${replyResult.category.replaceAll('_', ' ')}. The timeline was updated. Review it with someone you trust.`} label={lang === 'hi' ? 'जवाब की स्थिति सुनें' : lang === 'te' ? 'సమాధాన స్థితి వినండి' : 'Listen to reply update'}/></div>{replyResult.suggestedStatus && ticket?.status === 'Replied' && <button type="button" className={`${button} mt-3`} onClick={() => void changeStatus(replyResult.suggestedStatus, replyResult.suggestedStatus === 'Resolved' ? 'RESOLUTION_CONFIRMED_BY_USER' : 'ESCALATION_REVIEW', replyResult.suggestedStatus === 'Resolved' ? 'Marked resolved after reply review' : 'Marked for escalation review', 'Status changed locally after reviewing the lender reply. No complaint was submitted.')}>{replyResult.suggestedStatus === 'Resolved' ? 'Confirm as resolved' : 'Mark escalation for review'}<ArrowRight size={14}/></button>}</div>}
        {documentRequest.length > 0 && <section aria-label="Requested documents" className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/[0.05] p-4">
          <h4 className="text-sm font-semibold text-amber-100">Documents requested in this reply · {documentFiles.filter(Boolean).length} of {documentRequest.length} prepared</h4>
          <p className="mt-1 text-xs leading-5 text-slate-300">Use the spoken prompts and camera for each requested item. Draw solid covers over private details first. Those covers are applied on this device; only the covered image is sent to the attachment-preparation endpoint. The original photo stays in this page’s memory and is not attached.</p>
          <div className="mt-3 space-y-3">{documentRequest.map((name, index) => <GuidedDocumentCapture key={`${name}-${index}`} name={name} index={index} file={documentFiles[index] || null} onPrepared={(file) => { const next = [...documentFiles]; next[index] = file; setDocumentFiles(next); setMaskedApproved(false); }} onClear={() => { const next = [...documentFiles]; next[index] = null; setDocumentFiles(next); setMaskedApproved(false); }}/>)}</div>
          <label className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-300"><input type="checkbox" checked={maskedApproved} onChange={(event) => setMaskedApproved(event.target.checked)} disabled={!documentFiles.length || documentFiles.some((file) => !file)} className="mt-1 accent-indigo-400"/><span>I reviewed every covered preview with a trusted adult and checked that no private details remain visible.</span></label>
          <button type="button" disabled={!maskedApproved || documentFiles.some((file) => !file)} onClick={() => void openDocumentReplyDraft()} className={`${button} mt-3 disabled:cursor-not-allowed disabled:opacity-40`}><Mail size={15}/>Prepare reply with {documentRequest.length} attachment{documentRequest.length === 1 ? '' : 's'}<ArrowRight size={14}/></button>
          {replyDraftNotice && <p role="status" className="mt-3 text-xs leading-5 text-slate-300">{replyDraftNotice}</p>}
          <p className="mt-2 text-[11px] leading-5 text-slate-400">This creates a local .eml reply file with attachments. Import the lender response as .eml to include its sender and threading headers. Review the recipient and attachments in your mail app before sending.</p>
        </section>}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">
          <h3 className="text-sm font-semibold text-white">Refund check on the next statement</h3><p className="mt-1 text-xs leading-5 text-slate-400">Paste only the relevant credit line. The amount comparison happens in this browser; the full statement and pasted line are not stored.</p>
          <label htmlFor="statement-line" className="mt-4 block text-xs text-slate-300">Statement line</label><textarea id="statement-line" rows={3} value={statementLine} onChange={(event) => setStatementLine(event.target.value)} placeholder="e.g. Refund credit ₹800.00 CR" className="mt-2 w-full rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-100 outline-none focus:border-indigo-400"/>
          <button type="button" className={`${button} mt-3`} onClick={() => void checkStatementLine()} disabled={!ticket}><Check size={15}/>Check amount against ₹{refundAmount.toLocaleString('en-IN')}</button>
          {refundResult && <p role="status" className="mt-3 text-xs leading-5 text-slate-300">{refundResult}</p>}
          {ticket?.refundVerified && <p className="mt-2 text-xs text-indigo-200">A possible credit match is recorded in the local timeline.</p>}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">
          <h3 className="text-sm font-semibold text-white">Escalation prefill</h3><p className="mt-1 text-xs leading-5 text-slate-400">Prepare an editable draft from the ticket snapshot. Nothing is sent automatically.</p>
          <button type="button" className={`${button} mt-4`} onClick={() => void loadEscalationPrefill()}><Mail size={15}/>Build escalation prefill</button>
          {escalationError && <p role="alert" className="mt-3 text-xs text-rose-300">{escalationError}</p>}
          {escalation && <div className="mt-4 space-y-3"><div><label className="text-[11px] text-slate-400">Subject</label><input readOnly value={escalation.prefilled_subject} className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 p-2 text-xs text-slate-200"/></div><div><label className="text-[11px] text-slate-400">Editable body</label><textarea rows={7} value={escalation.prefilled_body} onChange={(event) => setEscalation({ ...escalation, prefilled_body: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 p-2 text-xs leading-5 text-slate-200"/></div><button type="button" className={button} onClick={() => void copyEscalation()}><Clipboard size={14}/>Copy draft text</button>{copyNotice && <p role="status" className="text-xs text-slate-400">{copyNotice}</p>}</div>}
        </div>
      </div>

      {ticket?.status === 'Resolved' && <div className="mt-5 rounded-2xl border border-indigo-300/25 bg-[linear-gradient(135deg,rgba(79,70,229,.13),rgba(2,6,23,.9)_60%)] p-5 sm:p-7">
        <div className="flex items-start gap-3"><MessageCircle className="mt-0.5 size-6 shrink-0 text-indigo-200"/><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-indigo-200">After confirmation</p><h3 className="mt-1 text-xl font-semibold text-white">Share a summary with someone you trust</h3><p className="mt-2 text-sm leading-6 text-slate-300">The WhatsApp link opens a draft for you to review. It includes the verdict, amount, directory grievance email, next step and account last four digits only.</p></div></div>
        <pre className="mt-5 overflow-x-auto whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-black/20 p-4 font-sans text-xs leading-5 text-slate-200">{shareSummary}</pre>
        <label className="mt-4 flex items-start gap-2 text-sm leading-5 text-slate-300"><input type="checkbox" checked={shareConfirmed} onChange={(event) => setShareConfirmed(event.target.checked)} className="mt-1 accent-indigo-400"/><span>I reviewed this summary and want to open WhatsApp to choose a family member.</span></label>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {shareConfirmed ? <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-14 items-center gap-3 rounded-xl bg-[#128C7E] px-6 py-4 text-base font-bold text-white shadow-lg transition hover:bg-[#0f766e]"><MessageCircle size={21}/>Send to a family member on WhatsApp</a> : <button type="button" disabled className="inline-flex min-h-14 items-center gap-3 rounded-xl bg-slate-800 px-6 py-4 text-base font-bold text-slate-500"><MessageCircle size={21}/>Review and confirm to open WhatsApp</button>}
          {shareConfirmed && canSharePdf && <button type="button" onClick={() => void shareLocalSummaryPdf()} className={button}><Share2 size={16}/>Share PDF from this device</button>}
          {shareConfirmed && <button type="button" onClick={downloadLocalSummaryPdf} className={button}><Download size={16}/>Download PDF</button>}
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-400">These share controls create the message and PDF on this device; they do not call the ClearEMI server. WhatsApp only sends after you select a recipient and confirm there. Choose a trusted person and review the recipient before sending.</p>
        {shareNotice && <p role="status" className="mt-3 text-xs text-slate-300">{shareNotice}</p>}
      </div>}

      {/* Task 42: Local Backup (JSON + Masked PDF) & Restore (File or Pasted Sent Email) */}
      <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">Local Case Backup &amp; Restore</h3>
            <p className="text-xs text-slate-400 mt-1">
              {(ticket?.sentAt || replyResult || ticket?.status !== 'Draft')
                ? 'Save a backup case file (JSON + masked PDF) after every send or logged reply. Zero cloud sync.'
                : 'Download a local backup or restore a ticket and 30-day countdown from a file or pasted sent email.'}
            </p>
          </div>
          {persistentGranted !== null && (
            <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-mono text-emerald-300">
              {persistentGranted ? 'Persistent storage granted' : 'Browser storage local'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => void downloadBackupCaseJson()} className={button}>
            <Download size={15} /> Download Backup Case (JSON)
          </button>
          <button type="button" onClick={downloadLocalSummaryPdf} className={button}>
            <Download size={15} /> Download Masked PDF
          </button>
          <label className={`${button} cursor-pointer`}>
            <Upload size={15} /> Restore from Backup File
            <input type="file" accept=".json" className="hidden" onChange={(e) => void handleRestoreFile(e)} />
          </label>
        </div>

        <div className="pt-3 border-t border-slate-800 space-y-2.5">
          <label htmlFor="restore-sent-email" className="block text-xs font-medium text-slate-300">
            Or restore from a pasted sent email (parses reference tag, date &amp; amount)
          </label>
          <textarea
            id="restore-sent-email"
            rows={3}
            value={pastedSentEmail}
            onChange={(e) => setPastedSentEmail(e.target.value)}
            placeholder="Paste your sent grievance email here (e.g., Ticket ID: case_1, Date: 2026-12-01, Refund: ₹800)..."
            className="w-full rounded-lg border border-slate-800 bg-slate-900 p-3 text-xs text-slate-100 focus:border-indigo-400 focus:outline-none"
          />
          <button type="button" onClick={() => void handleRestoreFromSentEmail()} className={button}>
            Restore from Pasted Email
          </button>
        </div>

        {backupNotice && <p role="status" className="text-xs text-emerald-300">{backupNotice}</p>}
        {restoreError && <p role="alert" className="text-xs text-rose-300">{restoreError}</p>}
      </div>
    </section>
  );
}

function ClockIcon() { return <span aria-hidden className="inline-grid size-4 place-items-center rounded-full border border-indigo-300/50 text-[9px] text-indigo-200">30</span>; }
