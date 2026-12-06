'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft, Check, CheckCircle2, Clock, Copy, ExternalLink, Flag,
  Lock, Mail, Search, ShieldAlert, ShieldCheck, UserCheck
} from 'lucide-react';
import { API_BASE_URL } from '@/lib/api';
import { saveEvent, saveTicket } from '@/lib/db';
import { useI18n } from '@/lib/i18n';

interface EscalationNode {
  level: string;
  role: string;
  contact: string;
  url: string;
  sla: string;
  lastVerified: string;
}

interface RegulatedApp {
  id: string;
  name: string;
  legalEntity: string;
  regulatorType: string;
  ombudsmanEligible: boolean;
  groEmail: string;
  nodalEmail: string;
  ladder: EscalationNode[];
}

const APPS_DIRECTORY: RegulatedApp[] = [
  {
    id: 'freecharge',
    name: 'Freecharge',
    legalEntity: 'Freecharge Payment Technologies Pvt. Ltd. (Axis Bank Group)',
    regulatorType: 'RBI-Authorized PPI Issuer & UPI TPAP',
    ombudsmanEligible: true,
    groEmail: 'grievance@freecharge.com',
    nodalEmail: 'nodalofficer@freecharge.com',
    ladder: [
      { level: 'Level 1', role: 'Customer Support', contact: 'care@freecharge.com', url: 'https://www.freecharge.in/help', sla: '3 working days', lastVerified: '2026-12-01' },
      { level: 'Level 2', role: 'Grievance Redressal Officer (GRO)', contact: 'grievance@freecharge.com', url: 'https://www.freecharge.in/grievance', sla: '7 working days', lastVerified: '2026-12-01' },
      { level: 'Level 3', role: 'Principal Nodal Officer (PNO)', contact: 'nodalofficer@freecharge.com', url: 'https://www.freecharge.in/grievance', sla: '15 days', lastVerified: '2026-12-01' },
      { level: 'Level 4', role: 'RBI Integrated Ombudsman (RB-IOS)', contact: 'cms.rbi.org.in · 14448', url: 'https://cms.rbi.org.in/', sla: '30-day statutory cap', lastVerified: '2026-12-05' },
    ],
  },
  {
    id: 'paytm',
    name: 'Paytm',
    legalEntity: 'One97 Communications Ltd. / Paytm Payments Bank Ltd.',
    regulatorType: 'UPI TPAP & RBI-Regulated Payments Bank',
    ombudsmanEligible: true,
    groEmail: 'grievance@paytm.com',
    nodalEmail: 'nodalofficer@paytmpayments.com',
    ladder: [
      { level: 'Level 1', role: 'Customer Support', contact: '24x7 In-App Help', url: 'https://paytm.com/care', sla: '3 working days', lastVerified: '2026-12-01' },
      { level: 'Level 2', role: 'Grievance Redressal Officer (GRO)', contact: 'grievance@paytm.com', url: 'https://paytm.com/grievance-redressal', sla: '7 working days', lastVerified: '2026-12-01' },
      { level: 'Level 3', role: 'Principal Nodal Officer (PNO)', contact: 'nodalofficer@paytmpayments.com', url: 'https://www.paytmpayments.com/grievance-redressal', sla: '15 days', lastVerified: '2026-12-01' },
      { level: 'Level 4', role: 'RBI Integrated Ombudsman (RB-IOS)', contact: 'cms.rbi.org.in · 14448', url: 'https://cms.rbi.org.in/', sla: '30-day statutory cap', lastVerified: '2026-12-05' },
    ],
  },
  {
    id: 'phonepe',
    name: 'PhonePe',
    legalEntity: 'PhonePe Private Limited',
    regulatorType: 'RBI-Authorized PPI Issuer & UPI TPAP',
    ombudsmanEligible: true,
    groEmail: 'grievance@phonepe.com',
    nodalEmail: 'nodal@phonepe.com',
    ladder: [
      { level: 'Level 1', role: 'Customer Support', contact: 'support.phonepe.com', url: 'https://support.phonepe.com/', sla: '3 working days', lastVerified: '2026-12-01' },
      { level: 'Level 2', role: 'Grievance Redressal Officer (GRO)', contact: 'grievance@phonepe.com', url: 'https://www.phonepe.com/grievance-policy/', sla: '7 working days', lastVerified: '2026-12-01' },
      { level: 'Level 3', role: 'Principal Nodal Officer (PNO)', contact: 'nodal@phonepe.com', url: 'https://www.phonepe.com/grievance-policy/', sla: '15 days', lastVerified: '2026-12-01' },
      { level: 'Level 4', role: 'RBI Integrated Ombudsman (RB-IOS)', contact: 'cms.rbi.org.in · 14448', url: 'https://cms.rbi.org.in/', sla: '30-day statutory cap', lastVerified: '2026-12-05' },
    ],
  },
  {
    id: 'amazonpay',
    name: 'Amazon Pay',
    legalEntity: 'Amazon Pay (India) Private Limited',
    regulatorType: 'RBI-Authorized PPI Issuer',
    ombudsmanEligible: true,
    groEmail: 'grievance-officer@amazonpay.in',
    nodalEmail: 'nodal-officer@amazonpay.in',
    ladder: [
      { level: 'Level 1', role: 'Customer Support', contact: 'amazon.in/gp/help/customer', url: 'https://www.amazon.in/gp/help/customer/display.html', sla: '3 working days', lastVerified: '2026-12-01' },
      { level: 'Level 2', role: 'Grievance Redressal Officer (GRO)', contact: 'grievance-officer@amazonpay.in', url: 'https://www.amazonpay.in/grievance', sla: '7 working days', lastVerified: '2026-12-01' },
      { level: 'Level 3', role: 'Principal Nodal Officer (PNO)', contact: 'nodal-officer@amazonpay.in', url: 'https://www.amazonpay.in/grievance', sla: '15 days', lastVerified: '2026-12-01' },
      { level: 'Level 4', role: 'RBI Integrated Ombudsman (RB-IOS)', contact: 'cms.rbi.org.in · 14448', url: 'https://cms.rbi.org.in/', sla: '30-day statutory cap', lastVerified: '2026-12-05' },
    ],
  },
  {
    id: 'mobikwik',
    name: 'Mobikwik',
    legalEntity: 'One MobiKwik Systems Limited',
    regulatorType: 'RBI-Authorized PPI Issuer',
    ombudsmanEligible: true,
    groEmail: 'grievance@mobikwik.com',
    nodalEmail: 'nodal@mobikwik.com',
    ladder: [
      { level: 'Level 1', role: 'Customer Support', contact: 'mobikwik.com/help', url: 'https://www.mobikwik.com/help', sla: '3 working days', lastVerified: '2026-12-01' },
      { level: 'Level 2', role: 'Grievance Redressal Officer (GRO)', contact: 'grievance@mobikwik.com', url: 'https://www.mobikwik.com/grievance-redressal', sla: '7 working days', lastVerified: '2026-12-01' },
      { level: 'Level 3', role: 'Principal Nodal Officer (PNO)', contact: 'nodal@mobikwik.com', url: 'https://www.mobikwik.com/grievance-redressal', sla: '15 days', lastVerified: '2026-12-01' },
      { level: 'Level 4', role: 'RBI Integrated Ombudsman (RB-IOS)', contact: 'cms.rbi.org.in · 14448', url: 'https://cms.rbi.org.in/', sla: '30-day statutory cap', lastVerified: '2026-12-05' },
    ],
  },
  {
    id: 'slice',
    name: 'slice',
    legalEntity: 'Quadrillion Finance Pvt. Ltd. / North East Small Finance Bank',
    regulatorType: 'RBI-Regulated NBFC / Small Finance Bank',
    ombudsmanEligible: true,
    groEmail: 'grievance@sliceit.com',
    nodalEmail: 'nodal@sliceit.com',
    ladder: [
      { level: 'Level 1', role: 'Customer Support', contact: 'help@sliceit.com', url: 'https://www.sliceit.com/', sla: '3 working days', lastVerified: '2026-12-01' },
      { level: 'Level 2', role: 'Grievance Redressal Officer (GRO)', contact: 'grievance@sliceit.com', url: 'https://www.sliceit.com/grievance-redressal/', sla: '7 working days', lastVerified: '2026-12-01' },
      { level: 'Level 3', role: 'Principal Nodal Officer (PNO)', contact: 'nodal@sliceit.com', url: 'https://www.sliceit.com/grievance-redressal/', sla: '15 days', lastVerified: '2026-12-01' },
      { level: 'Level 4', role: 'RBI Integrated Ombudsman (RB-IOS)', contact: 'cms.rbi.org.in · 14448', url: 'https://cms.rbi.org.in/', sla: '30-day statutory cap', lastVerified: '2026-12-05' },
    ],
  },
  {
    id: 'kreditbee',
    name: 'KreditBee',
    legalEntity: 'Krazybee Services Private Limited',
    regulatorType: 'RBI-Registered NBFC',
    ombudsmanEligible: true,
    groEmail: 'grievance@kreditbee.in',
    nodalEmail: 'nodal@kreditbee.in',
    ladder: [
      { level: 'Level 1', role: 'Customer Support', contact: 'help@kreditbee.in', url: 'https://www.kreditbee.in/', sla: '3 working days', lastVerified: '2026-12-01' },
      { level: 'Level 2', role: 'Grievance Redressal Officer (GRO)', contact: 'grievance@kreditbee.in', url: 'https://www.kreditbee.in/grievance-redressal', sla: '7 working days', lastVerified: '2026-12-01' },
      { level: 'Level 3', role: 'Principal Nodal Officer (PNO)', contact: 'nodal@kreditbee.in', url: 'https://www.kreditbee.in/grievance-redressal', sla: '15 days', lastVerified: '2026-12-01' },
      { level: 'Level 4', role: 'RBI Integrated Ombudsman (RB-IOS)', contact: 'cms.rbi.org.in · 14448', url: 'https://cms.rbi.org.in/', sla: '30-day statutory cap', lastVerified: '2026-12-05' },
    ],
  },
  {
    id: 'navi',
    name: 'Navi',
    legalEntity: 'Navi Finserv Limited',
    regulatorType: 'RBI-Registered NBFC',
    ombudsmanEligible: true,
    groEmail: 'grievance@navi.com',
    nodalEmail: 'nodal@navi.com',
    ladder: [
      { level: 'Level 1', role: 'Customer Support', contact: 'help@navi.com', url: 'https://navi.com/', sla: '3 working days', lastVerified: '2026-12-01' },
      { level: 'Level 2', role: 'Grievance Redressal Officer (GRO)', contact: 'grievance@navi.com', url: 'https://navi.com/finserv/grievance-redressal', sla: '7 working days', lastVerified: '2026-12-01' },
      { level: 'Level 3', role: 'Principal Nodal Officer (PNO)', contact: 'nodal@navi.com', url: 'https://navi.com/finserv/grievance-redressal', sla: '15 days', lastVerified: '2026-12-01' },
      { level: 'Level 4', role: 'RBI Integrated Ombudsman (RB-IOS)', contact: 'cms.rbi.org.in · 14448', url: 'https://cms.rbi.org.in/', sla: '30-day statutory cap', lastVerified: '2026-12-05' },
    ],
  },
];

const UNKNOWN_LADDER: EscalationNode[] = [
  { level: 'Level 1', role: 'App Support / Developer Contact', contact: 'Play Store Developer Email', url: 'https://play.google.com/store', sla: '3–5 working days', lastVerified: '2026-12-05' },
  { level: 'Level 2', role: 'NPCI UPI / Sponsor Bank Dispute', contact: 'npci.org.in/what-we-do/upi/dispute-redressal-mechanism', url: 'https://www.npci.org.in/what-we-do/upi/dispute-redressal-mechanism', sla: '7 working days', lastVerified: '2026-12-05' },
  { level: 'Level 3', role: 'RBI Sachet (Unregulated Entities)', contact: 'sachet.rbi.org.in', url: 'https://sachet.rbi.org.in/', sla: '15 days', lastVerified: '2026-12-05' },
  { level: 'Level 4', role: 'National Cyber Crime & RB-IOS (if RBI-backed)', contact: 'cybercrime.gov.in · 1930 / cms.rbi.org.in', url: 'https://cybercrime.gov.in/', sla: '30-day statutory cap', lastVerified: '2026-12-05' },
];

export default function AccountBlockedWizardPage() {
  const { t, lang } = useI18n();

  // Age & Guardian Path
  const [isUnder18, setIsUnder18] = useState(false);
  const [guardianName, setGuardianName] = useState('');
  const [guardianRelation, setGuardianRelation] = useState<'Father' | 'Mother' | 'Legal Guardian'>('Father');
  const [guardianContact, setGuardianContact] = useState('');

  // Step 0: App Search & Unknown Discovery
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null); // 'unknown' or app.id
  const [discoveredIssuer, setDiscoveredIssuer] = useState('');
  const [proceedUnidentified, setProceedUnidentified] = useState(false);

  // Stage 2: Outdated feedback state per level
  const [outdatedOpenLevel, setOutdatedOpenLevel] = useState<string | null>(null);
  const [outdatedReason, setOutdatedReason] = useState<'Wrong email' | 'Broken link' | 'Policy changed'>('Wrong email');
  const [outdatedNote, setOutdatedNote] = useState('');
  const [flaggedLevels, setFlaggedLevels] = useState<Record<string, string>>({});

  // Stage 3: Pre-Filing Checklist
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  // Stage 4: Email Composer
  const [emailTo, setEmailTo] = useState('');
  const [emailCc, setEmailCc] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailCustomized, setEmailCustomized] = useState(false);
  const [copied, setCopied] = useState(false);

  // Stage 5: Ticket Timeline
  const [ticketSaved, setTicketSaved] = useState(false);
  const [ticketIdInput, setTicketIdInput] = useState('');
  const [ticketStage, setTicketStage] = useState<'Draft Ready' | 'Sent to GRO' | 'Escalated to Nodal' | 'RB-IOS Eligible'>('Draft Ready');
  const [createdAtStr, setCreatedAtStr] = useState('');

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return APPS_DIRECTORY;
    return APPS_DIRECTORY.filter(
      (a) => a.name.toLowerCase().includes(q) || a.legalEntity.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const selectedApp = useMemo(
    () => APPS_DIRECTORY.find((a) => a.id === selectedAppId) || null,
    [selectedAppId]
  );

  const isUnknownMode = selectedAppId === 'unknown';
  const showWizardStages = Boolean(selectedApp || (isUnknownMode && (discoveredIssuer.trim() || proceedUnidentified)));

  const activeLadder = selectedApp ? selectedApp.ladder : UNKNOWN_LADDER;

  const checklistItems = useMemo(() => {
    const base = [
      { id: 'mobile', label: 'Registered mobile number linked to account/wallet' },
      { id: 'wallet_id', label: 'Account / Wallet / Customer ID' },
      { id: 'block_date', label: 'Exact date & time of account block or closure' },
      { id: 'screenshot', label: 'Screenshot of block notice & held balance (₹)' },
      { id: 'prior_ticket', label: 'Prior customer support ticket ID (if any)' },
      { id: 'kyc_status', label: 'KYC verification status (Full KYC / Min KYC)' },
    ];
    if (isUnder18) {
      base.push({ id: 'guardian_proof', label: 'Parent / Legal Guardian ID & relationship proof (Minor Account)' });
    }
    return base;
  }, [isUnder18]);

  const checkedCount = checklistItems.filter((item) => checkedItems[item.id]).length;

  // Build dynamic default email when app / guardian / language changes
  const generatedEmail = useMemo(() => {
    const entityName = selectedApp
      ? selectedApp.name
      : discoveredIssuer.trim() || searchQuery.trim() || 'Unidentified App Operator';
    const legalName = selectedApp
      ? selectedApp.legalEntity
      : discoveredIssuer.trim() || 'Underlying RBI-Regulated PPI / NBFC Sponsor';
    const to = selectedApp ? selectedApp.groEmail : 'grievance@app-operator.example';
    const cc = selectedApp ? selectedApp.nodalEmail : '';

    const guardianClause = isUnder18
      ? `\nMINOR ACCOUNT REPRESENTATION & PARENTAL CONSENT:\nI am writing in my capacity as the ${guardianRelation} (${guardianName || '[Guardian Name]'}, Contact: ${guardianContact || '[Guardian Contact]'}) and legal guardian of the minor account holder. Under RBI Master Directions and Indian Contract Law, all account closure/unblock communications and fund releases must be routed through me as lawful guardian.\n`
      : '';

    const langPrefix =
      lang === 'te'
        ? '[తెలుగు సూచన: మీరు ఈ అధికారిక ఫిర్యాదు డ్రాఫ్ట్‌ను సమీక్షించి పంపవచ్చు]\n\n'
        : lang === 'hi'
        ? '[हिन्दी नोट: आप इस औपचारिक शिकायत ड्राफ्ट की समीक्षा करके भेज सकते हैं]\n\n'
        : '';

    const subject = selectedApp
      ? `Formal Grievance: Unlawful Account Block / Balance Hold on ${entityName} Wallet`
      : `Legal & Regulatory Notice: Account Block & Mandatory Disclosure of RBI-Regulated Issuer (${entityName})`;

    const body = `${langPrefix}Dear Grievance Redressal Officer,\n${legalName}\n\nSubject: ${subject}\n${guardianClause}\nI am writing to formally contest the sudden block/closure of my ${entityName} account/wallet and the retention of my balance without prior reasoned notice.\n\nDetails:\n- App / Platform: ${entityName}\n- Registered Mobile / Account ID: [Enter Mobile / Wallet ID]\n- Date of Block / Closure: [YYYY-MM-DD]\n- Held Balance: ₹[Amount]\n\nDemands:\n1. Provide the exact written reason and regulatory clause for the block/closure within 7 working days.\n2. Immediately unblock the account or release the full remaining balance to my verified bank account.\n${!selectedApp ? '3. Disclose the full legal name, CIN, and RBI registration number of your underlying PPI/NBFC sponsor bank.\n' : ''}\nIf unresolved within 30 days, I will escalate this matter to the RBI Integrated Ombudsman Scheme (cms.rbi.org.in).\n\nSincerely,\n${isUnder18 ? `${guardianName || '[Guardian Name]'} (${guardianRelation} & Legal Guardian)` : '[Account Holder Name]'}`;

    return { to, cc, subject, body };
  }, [selectedApp, discoveredIssuer, searchQuery, isUnder18, guardianName, guardianRelation, guardianContact, lang]);

  const effectiveTo = emailCustomized ? emailTo : generatedEmail.to;
  const effectiveCc = emailCustomized ? emailCc : generatedEmail.cc;
  const effectiveSubject = emailCustomized ? emailSubject : generatedEmail.subject;
  const effectiveBody = emailCustomized ? emailBody : generatedEmail.body;

  const selectApp = (id: string) => {
    setSelectedAppId(id);
    setEmailCustomized(false);
    setTicketSaved(false);
    if (id !== 'unknown') {
      setProceedUnidentified(false);
    }
  };

  const handleFlagOutdated = async (node: EscalationNode) => {
    const appId = selectedApp ? selectedApp.id : 'unknown';
    try {
      await fetch(`${API_BASE_URL}/api/v1/feedback/outdated`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          app_id: appId,
          level: node.level,
          reason: outdatedReason,
          note: outdatedNote || undefined,
          channel_url: node.url,
        }),
      });
    } catch {
      // Graceful local fallback when backend is offline
    }
    const ts = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
    setFlaggedLevels((prev) => ({ ...prev, [node.level]: ts }));
    setOutdatedOpenLevel(null);
    setOutdatedNote('');
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(`To: ${effectiveTo}\nCC: ${effectiveCc}\nSubject: ${effectiveSubject}\n\n${effectiveBody}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveTimeline = async () => {
    const nowIso = new Date().toISOString();
    const dueIso = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
    const ticketId = ticketIdInput.trim() || `tkt_${Date.now()}`;
    const entityName = selectedApp ? selectedApp.name : discoveredIssuer.trim() || 'Unknown App';

    try {
      await saveTicket({
        id: ticketId,
        caseId: ticketId,
        bankName: entityName,
        status: 'Sent to GRO',
        dueDate: dueIso,
        createdAt: nowIso,
        content: effectiveBody,
        sentAt: nowIso,
        disputeType: 'account_blocked',
      });
      await saveEvent({
        id: `evt_${Date.now()}`,
        ticketId,
        status: 'Sent to GRO',
        eventType: 'GRO_SENT',
        title: `Grievance prepared for ${entityName}`,
        details: effectiveSubject,
        createdAt: nowIso,
      });
    } catch {
      // Ignore if IndexedDB unavailable in SSR
    }

    setTicketSaved(true);
    setTicketStage('Sent to GRO');
    setCreatedAtStr(nowIso.slice(0, 10));
  };

  const inputCls = 'w-full h-10 bg-[#090D16] border border-white/10 rounded-lg px-3 text-xs text-white focus:border-[#38BDF8] focus:outline-none transition-colors duration-150';
  const labelCls = 'block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-[0.08em]';

  return (
    <main id="main-content" className="min-h-screen bg-[#090D16] text-slate-100 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Bar */}
        <div className="border-b border-slate-400/[0.12] pb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-mono-code text-[11px] text-slate-400 mb-1.5">
              <Link href="/app" className="hover:text-[#38BDF8] flex items-center gap-1">
                <ArrowLeft size={12} /> Workspace
              </Link>
              <span>/</span>
              <span className="text-slate-300">{t('navAccountBlocked')}</span>
            </div>
            <h1 className="text-xl font-semibold text-white tracking-tight flex items-center gap-2">
              <Lock className="h-5 w-5 text-[#38BDF8]" /> {t('accountBlockedTitle')}
            </h1>
            <p className="text-xs text-slate-400 mt-1">{t('accountBlockedSubtitle')}</p>
          </div>
        </div>

        {/* Under-18 Guardian Path Toggle */}
        <section className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <UserCheck size={15} className="text-[#38BDF8]" />
              <span>Applicant Age & Representation</span>
            </div>
            <div className="inline-flex rounded-lg border border-white/10 bg-[#090D16] p-1 text-xs">
              <button
                type="button"
                onClick={() => setIsUnder18(false)}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                  !isUnder18 ? 'bg-[#38BDF8] text-[#090D16] font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t('applicant18Plus')}
              </button>
              <button
                type="button"
                onClick={() => setIsUnder18(true)}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                  isUnder18 ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t('applicantUnder18')}
              </button>
            </div>
          </div>

          {isUnder18 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-400/[0.12]">
              <div>
                <label className={labelCls}>Parent / Legal Guardian Name *</label>
                <input
                  type="text"
                  value={guardianName}
                  onChange={(e) => { setGuardianName(e.target.value); setEmailCustomized(false); }}
                  placeholder="e.g. Suresh Reddy"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Relationship *</label>
                <select
                  value={guardianRelation}
                  onChange={(e) => { setGuardianRelation(e.target.value as any); setEmailCustomized(false); }}
                  className={inputCls}
                >
                  <option value="Father">Father</option>
                  <option value="Mother">Mother</option>
                  <option value="Legal Guardian">Legal Guardian</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Guardian Contact Email / Phone *</label>
                <input
                  type="text"
                  value={guardianContact}
                  onChange={(e) => { setGuardianContact(e.target.value); setEmailCustomized(false); }}
                  placeholder="guardian@example.com / +91..."
                  className={inputCls}
                />
              </div>
            </div>
          )}
        </section>

        {/* Step 0: App Search & Unknown-Entity Discovery */}
        <section className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-5 space-y-4">
          <div>
            <label className={labelCls}>Step 0 · Select App, Wallet, or Lender</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchAppPlaceholder')}
                className="w-full h-10 rounded-lg border border-white/10 bg-[#090D16] pl-9 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-[#38BDF8]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {filteredApps.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => selectApp(app.id)}
                className={`h-8 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  selectedAppId === app.id
                    ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-white'
                    : 'border-white/10 bg-[#090D16] text-slate-300 hover:border-white/25'
                }`}
              >
                {app.name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => selectApp('unknown')}
              className={`h-8 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                selectedAppId === 'unknown'
                  ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                  : 'border-amber-500/30 bg-[#090D16] text-amber-300 hover:border-amber-500/60'
              }`}
            >
              {t('unknownAppChip')}
            </button>
          </div>

          {/* Unknown Entity Discovery Guide */}
          {isUnknownMode && (
            <div className="rounded-xl border border-amber-500/30 bg-[#090D16] p-4 space-y-3">
              <h2 className="text-xs font-semibold text-amber-300 uppercase tracking-wider">
                How to Find the Regulated Issuer in the App&apos;s Terms
              </h2>
              <ol className="space-y-2 text-xs text-slate-300 list-decimal pl-4">
                <li>
                  <strong className="text-white">In-app Terms &amp; Conditions / Grievance Policy:</strong> Search for{' '}
                  <code className="font-mono-code text-[#38BDF8]">&quot;PPI&quot;</code>,{' '}
                  <code className="font-mono-code text-[#38BDF8]">&quot;NBFC&quot;</code>,{' '}
                  <code className="font-mono-code text-[#38BDF8]">&quot;RBI Registration&quot;</code>, or{' '}
                  <code className="font-mono-code text-[#38BDF8]">&quot;Grievance Officer&quot;</code>.
                </li>
                <li>
                  <strong className="text-white">Privacy Policy / Nodal Officer disclosure:</strong> Extract the legal entity CIN, registered address, and <code className="font-mono-code text-[#38BDF8]">nodal@</code> or <code className="font-mono-code text-[#38BDF8]">grievance@</code> email.
                </li>
                <li>
                  <strong className="text-white">Google Play Store → App Support / Developer Contact &amp; SMS/UPI mandate header:</strong> Extract the sponsor bank or regulated PPI/NBFC partner name.
                </li>
              </ol>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 pt-2 items-end">
                <div>
                  <label className={labelCls}>Discovered Regulated Issuer Name (Optional)</label>
                  <input
                    type="text"
                    value={discoveredIssuer}
                    onChange={(e) => { setDiscoveredIssuer(e.target.value); setEmailCustomized(false); }}
                    placeholder="e.g. XYZ Finserv Pvt. Ltd. or Sponsor Bank"
                    className={inputCls}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setProceedUnidentified(true)}
                  className="h-10 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Proceed as Unidentified / Unregulated App
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Strict 5-Stage Progression */}
        {showWizardStages && (
          <div className="space-y-6">
            {/* Stage 1: Responsibility & RBI Ombudsman Eligibility Banner */}
            <section className={`rounded-xl border p-5 ${selectedApp ? 'border-emerald-500/30 bg-[#0F1623]' : 'border-amber-500/30 bg-[#0F1623]'}`}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="font-mono-code text-[11px] uppercase tracking-wider text-slate-400">
                    Stage 1 · Responsibility &amp; RBI Ombudsman Eligibility
                  </div>
                  <h2 className="text-base font-semibold text-white flex items-center gap-2">
                    {selectedApp ? <ShieldCheck className="h-4 w-4 text-emerald-400" /> : <ShieldAlert className="h-4 w-4 text-amber-400" />}
                    {selectedApp
                      ? `Who Is Responsible: ${selectedApp.legalEntity}`
                      : `Who Is Responsible: ${discoveredIssuer.trim() || 'Unverified App Wrapper — Check Underlying RBI-Regulated PPI/NBFC Partner or File Cyber/App-Store Escalation'}`}
                  </h2>
                  <p className="text-xs text-slate-300">
                    {selectedApp
                      ? `${selectedApp.regulatorType} · Official Grievance Officer (${selectedApp.groEmail}) & Nodal Officer (${selectedApp.nodalEmail})`
                      : 'Demand written disclosure of the underlying RBI-regulated PPI/NBFC sponsor bank or escalate to NPCI / RBI Sachet / Cyber Crime.'}
                  </p>
                </div>

                <span
                  className={`font-mono-code text-[11px] font-semibold px-3 py-1.5 rounded-lg border ${
                    selectedApp
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {selectedApp
                    ? 'ELIGIBLE — Covered under RBI Integrated Ombudsman Scheme (RB-IOS, 2021)'
                    : 'CONDITIONAL — Applies ONLY if backed by an RBI-regulated Bank/NBFC/PPI'}
                </span>
              </div>
              {!selectedApp && (
                <p className="mt-3 text-xs text-amber-200/90 border-t border-white/10 pt-3">
                  Route unregulated entities to NPCI Dispute Redressal, RBI Sachet Portal (<code className="font-mono-code">sachet.rbi.org.in</code>), National Cyber Crime (<code className="font-mono-code">1930</code>), &amp; App Store Takedown.
                </p>
              )}
            </section>

            {/* Stage 2: Escalation Ladder with Official Links, Dates & "This Looks Outdated" */}
            <section className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-5 space-y-4">
              <div className="font-mono-code text-[11px] uppercase tracking-wider text-slate-400">
                Stage 2 · 4-Level Escalation Ladder &amp; Verification
              </div>
              <div className="divide-y divide-slate-400/[0.12] border border-slate-400/[0.12] rounded-lg bg-[#090D16]">
                {activeLadder.map((node) => (
                  <div key={node.level} className="p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-code text-[11px] font-semibold text-[#38BDF8]">{node.level}</span>
                          <span className="text-sm font-medium text-white">{node.role}</span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400 font-mono-code tabular-nums">
                          <a
                            href={node.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#38BDF8] hover:underline inline-flex items-center gap-1"
                          >
                            {node.contact} <ExternalLink size={11} />
                          </a>
                          <span>· SLA: {node.sla}</span>
                          <span className="rounded border border-white/10 bg-[#0F1623] px-2 py-0.5 text-[10px] text-slate-300">
                            Last Verified: {node.lastVerified}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {flaggedLevels[node.level] ? (
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-mono-code text-[10px] text-amber-300">
                            <Flag size={11} /> Flagged for verification — timestamp recorded
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setOutdatedOpenLevel(outdatedOpenLevel === node.level ? null : node.level)}
                            className="h-7 px-2.5 rounded-md border border-white/10 bg-[#0F1623] hover:border-amber-500/50 text-[11px] text-slate-300 hover:text-amber-300 inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Flag size={11} /> This looks outdated
                          </button>
                        )}
                      </div>
                    </div>

                    <AnimatePresence>
                      {outdatedOpenLevel === node.level && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-2 p-3 rounded-lg border border-amber-500/30 bg-[#0F1623] flex flex-wrap items-center gap-2.5">
                            <select
                              value={outdatedReason}
                              onChange={(e) => setOutdatedReason(e.target.value as any)}
                              className="h-8 rounded-md border border-white/10 bg-[#090D16] px-2.5 text-xs text-white"
                            >
                              <option value="Wrong email">Wrong email</option>
                              <option value="Broken link">Broken link</option>
                              <option value="Policy changed">Policy changed</option>
                            </select>
                            <input
                              type="text"
                              value={outdatedNote}
                              onChange={(e) => setOutdatedNote(e.target.value)}
                              placeholder="Optional note..."
                              className="h-8 flex-1 min-w-[160px] rounded-md border border-white/10 bg-[#090D16] px-2.5 text-xs text-white"
                            />
                            <button
                              type="button"
                              onClick={() => handleFlagOutdated(node)}
                              className="h-8 px-3 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer"
                            >
                              Submit Flag
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            </section>

            {/* Stage 3: Pre-Filing Details Checklist */}
            <section className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono-code text-[11px] uppercase tracking-wider text-slate-400">
                  Stage 3 · Pre-Filing Details Checklist
                </span>
                <span className="font-mono-code tabular-nums text-xs font-semibold text-emerald-400">
                  {checkedCount} / {checklistItems.length} items ready
                </span>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {checklistItems.map((item) => {
                  const checked = Boolean(checkedItems[item.id]);
                  return (
                    <label
                      key={item.id}
                      className={`flex items-center gap-2.5 rounded-lg border p-3 text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'border-emerald-500/40 bg-emerald-500/[0.08] text-white'
                          : 'border-white/10 bg-[#090D16] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => setCheckedItems((prev) => ({ ...prev, [item.id]: e.target.checked }))}
                        className="accent-emerald-500"
                      />
                      <span>{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </section>

            {/* Stage 4: Ready-to-Send Email Composer */}
            <section className="rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono-code text-[11px] uppercase tracking-wider text-slate-400">
                  Stage 4 · Ready-to-Send Email Composer
                </span>
                <span className="font-mono-code text-[10px] text-emerald-400">READY TO SEND</span>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>To</label>
                  <input
                    type="text"
                    value={effectiveTo}
                    onChange={(e) => { setEmailCustomized(true); setEmailTo(e.target.value); setEmailCc(effectiveCc); setEmailSubject(effectiveSubject); setEmailBody(effectiveBody); }}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>CC</label>
                  <input
                    type="text"
                    value={effectiveCc}
                    onChange={(e) => { setEmailCustomized(true); setEmailCc(e.target.value); setEmailTo(effectiveTo); setEmailSubject(effectiveSubject); setEmailBody(effectiveBody); }}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Subject</label>
                <input
                  type="text"
                  value={effectiveSubject}
                  onChange={(e) => { setEmailCustomized(true); setEmailSubject(e.target.value); setEmailTo(effectiveTo); setEmailCc(effectiveCc); setEmailBody(effectiveBody); }}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Body</label>
                <textarea
                  rows={10}
                  value={effectiveBody}
                  onChange={(e) => { setEmailCustomized(true); setEmailBody(e.target.value); setEmailTo(effectiveTo); setEmailCc(effectiveCc); setEmailSubject(effectiveSubject); }}
                  className="w-full bg-[#090D16] border border-white/10 rounded-lg p-3 font-mono-code text-xs text-slate-200 leading-relaxed focus:border-[#38BDF8] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="h-10 px-4 rounded-lg border border-white/10 bg-[#090D16] hover:border-white/25 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  {copied ? 'Copied Email' : 'Copy Email'}
                </button>
                <a
                  href={`mailto:${encodeURIComponent(effectiveTo)}?cc=${encodeURIComponent(effectiveCc)}&subject=${encodeURIComponent(effectiveSubject)}&body=${encodeURIComponent(effectiveBody)}`}
                  className="h-10 px-4 rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 hover:bg-[#38BDF8]/20 text-xs font-medium text-[#38BDF8] inline-flex items-center gap-1.5"
                >
                  <Mail size={14} /> Open in Mail App
                </a>
                <button
                  type="button"
                  onClick={handleSaveTimeline}
                  className="h-10 px-5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Clock size={14} /> Save &amp; Start Ticket Timeline
                </button>
              </div>
            </section>

            {/* Stage 5: Interactive Ticket & SLA Timeline */}
            {ticketSaved && (
              <section className="rounded-xl border border-emerald-500/30 bg-[#0F1623] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-mono-code text-[11px] uppercase tracking-wider text-emerald-400">
                      Stage 5 · Interactive Ticket &amp; SLA Timeline
                    </div>
                    <h3 className="text-sm font-semibold text-white mt-1">
                      Tracked Case Active · Status: <span className="text-[#38BDF8]">{ticketStage}</span>
                    </h3>
                  </div>
                  <span className="font-mono-code tabular-nums text-xs px-3 py-1 rounded-md border border-[#38BDF8]/30 bg-[#38BDF8]/10 text-[#38BDF8]">
                    RB-IOS Countdown: 30 days remaining
                  </span>
                </div>

                <div className="grid md:grid-cols-3 gap-3">
                  {[
                    { day: 'Day 0', title: 'Level 1 / GRO Complaint Sent', detail: `Recorded ${createdAtStr}`, active: true },
                    { day: 'Day 7–15', title: 'Nodal Officer Escalation Trigger', detail: 'Escalate if no written resolution', active: ticketStage === 'Escalated to Nodal' || ticketStage === 'RB-IOS Eligible' },
                    { day: 'Day 30', title: 'RBI Ombudsman Eligibility Unlocked', detail: 'File on cms.rbi.org.in', active: ticketStage === 'RB-IOS Eligible' },
                  ].map((m) => (
                    <div
                      key={m.day}
                      className={`rounded-lg border p-3.5 ${
                        m.active ? 'border-emerald-500/40 bg-emerald-500/[0.08]' : 'border-white/10 bg-[#090D16]'
                      }`}
                    >
                      <div className="font-mono-code text-[11px] font-bold text-[#38BDF8]">{m.day}</div>
                      <div className="text-xs font-semibold text-white mt-1">{m.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{m.detail}</div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-400/[0.12]">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={ticketIdInput}
                      onChange={(e) => setTicketIdInput(e.target.value)}
                      placeholder="Log support ticket ID (e.g. FC-99201)"
                      className="h-9 w-64 rounded-lg border border-white/10 bg-[#090D16] px-3 text-xs text-white"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['Draft Ready', 'Sent to GRO', 'Escalated to Nodal', 'RB-IOS Eligible'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setTicketStage(st)}
                        className={`h-8 px-3 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                          ticketStage === st
                            ? 'bg-emerald-500 text-slate-950 font-semibold'
                            : 'border border-white/10 bg-[#090D16] text-slate-300 hover:text-white'
                        }`}
                      >
                        {st === ticketStage && <CheckCircle2 size={11} className="inline mr-1" />}
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
