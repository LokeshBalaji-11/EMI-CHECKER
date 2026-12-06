'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, CalendarClock, ExternalLink, Mail, ShieldAlert } from 'lucide-react';
import { api, handleApiError } from '@/lib/api';

const checkedOn = '2026-12-05';
const cyberSource = 'https://i4c.mha.gov.in/ncrp.aspx';
const ombudsmanSource = 'https://www.rbi.org.in/Scripts/FAQDisplay.aspx?Id=153';
const bankInfo = {
  SBI: {
    label: 'State Bank of India',
    page: 'https://sbi.bank.in/web/customer-care/contact-us',
    step: 'Use YONO SBI or SBI Internet Banking to report an unauthorised transaction. The contact page lists the bank’s current reporting options, including its dedicated unauthorised-transaction route.',
  },
  HDFC: {
    label: 'HDFC Bank',
    page: 'https://www.hdfcbank.com/personal/need-help/contact-us',
    step: 'Use HDFC Bank MobileBanking or NetBanking to report the transaction. For a card, choose the card controls to block it; the official contact page lists current help options.',
  },
  ICICI: {
    label: 'ICICI Bank',
    page: 'https://www.icicibank.com/support',
    step: 'Use iMobile Pay or Internet Banking to report the transaction and block a card if needed. If the menu has changed, follow the current fraud-reporting route on ICICI Bank’s support page.',
  },
} as const;

type BankKey = keyof typeof bankInfo | 'other';
type Channel = 'UPI' | 'Card' | 'Net banking' | 'Loan app' | 'Call' | 'SMS';
type Timeline = {
  status: string;
  regime: string;
  reporting_window: string;
  deadlines: { zero_liability_report_by: string; limited_liability_report_by?: string | null; temporary_credit_by?: string | null; resolution_by: string };
  reporting_countdown: { value: number; unit: string; deadline: string | null; window: string };
  next_action: string;
  covered_by_framework: boolean;
  compensation?: { requirements: string[]; rate_percent: number; maximum_rupees: number; eligible_gross_loss_max_rupees: number } | null;
};

const channels: Channel[] = ['UPI', 'Card', 'Net banking', 'Loan app', 'Call', 'SMS'];
const actionButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-300 px-4 py-3 text-sm font-semibold text-[#091410] transition hover:bg-emerald-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-100';
const secondaryButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/[0.08]';
const panel = 'rounded-2xl border border-white/[0.09] bg-[#0d1720] p-5 sm:p-6';

function indiaToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function safeOfficialUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : '';
  } catch { return ''; }
}

function SourceLine({ href, label, number }: { href: string; label: string; number?: string }) {
  return <div className="mt-3 rounded-xl border border-white/[0.07] bg-black/15 p-3">
    <p className="text-sm font-semibold text-slate-100">{number ? `${label}: ${number}` : label}</p>
    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
      <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-emerald-200 underline underline-offset-4">Source checked {checkedOn} · unverified<ExternalLink size={12}/></a>
      <a href={href} target="_blank" rel="noreferrer" className="text-slate-300 underline underline-offset-4">Open the official page</a>
      <a href={href} target="_blank" rel="noreferrer" className="text-amber-200 underline underline-offset-4">This looks outdated · contact the organization</a>
    </div>
  </div>;
}

export default function CheatedWizard({ onRestart }: { onRestart: () => void }) {
  const [bank, setBank] = useState<BankKey>('SBI');
  const [otherBank, setOtherBank] = useState('');
  const [channel, setChannel] = useState<Channel>('UPI');
  const [transactionDate, setTransactionDate] = useState('');
  const [officialPage, setOfficialPage] = useState('');
  const [complaintNumber, setComplaintNumber] = useState('');
  const [complaintTime, setComplaintTime] = useState('');
  const [plan, setPlan] = useState(false);
  const [timeline, setTimeline] = useState<Timeline | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const selectedBank = bank === 'other' ? null : bankInfo[bank];
  const officialUrl = selectedBank?.page || safeOfficialUrl(officialPage);
  const bankName = bank === 'other' ? otherBank.trim() : bankInfo[bank].label;
  const reportDate = useMemo(() => indiaToday(), []);
  const product = channel === 'Card' ? 'credit_card' : channel === 'UPI' ? 'upi' : channel === 'Net banking' ? 'net_banking' : channel === 'Loan app' ? 'digital_payment' : 'digital_payment';

  const buildPlan = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPlan(true); setLoading(true); setError(''); setTimeline(null);
    try {
      const result = await api.fraudTimeline({ transaction_date: transactionDate, report_date: reportDate, bank: bankName, product });
      setTimeline(result as Timeline);
    } catch (reason) { setError(handleApiError(reason)); }
    finally { setLoading(false); }
  };

  const draftHref = useMemo(() => {
    const subject = `Fraud report follow-up · ${bankName || 'my bank'}`;
    const body = [
      `Bank: ${bankName || 'Not selected'}`,
      `How it happened: ${channel}`,
      `Transaction date: ${transactionDate}`,
      `Bank complaint/reference number: ${complaintNumber || 'Please add the bank complaint number'}`,
      `Time reported to bank: ${complaintTime || 'Please add the time reported'}`,
      '',
      'Please register this written fraud complaint, confirm the action taken to stop further loss, and share the investigation status and applicable customer-protection policy.',
      '',
      'I will send this to the grievance contact listed on the bank’s official website or use the official grievance form. I have not included account or card numbers in this draft.',
    ].join('\n');
    return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [bankName, channel, transactionDate, complaintNumber, complaintTime]);

  const channelAction = channel === 'Card'
    ? 'Block or freeze the card now in the bank app, then report the unauthorised transaction.'
    : channel === 'Net banking'
      ? 'Lock or secure online banking access using the bank app or official website, then report the transaction.'
      : channel === 'Call' || channel === 'SMS'
        ? 'Do not call back, reply, or follow links. If you shared information or money moved, report it through the bank app or official site.'
        : channel === 'Loan app'
          ? 'Stop payments to the suspected app. Contact the bank or lender that processed the payment using its official app or website.'
          : 'Report the UPI payment in the bank or UPI app and ask the bank to stop further debits or transfers.';

  return <section className="mt-8" aria-labelledby="cheated-title">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-rose-200">I was cheated</p><h2 id="cheated-title" className="mt-2 text-2xl font-semibold text-white">Let’s stop more money from leaving</h2><p className="mt-2 text-sm leading-6 text-slate-400">Only bank name, product and dates are used to request the deadline. No complaint is sent. Confirm bank contact details on the bank’s own website. Ignore numbers sent by SMS or callers.</p></div><button type="button" onClick={onRestart} className="text-sm text-slate-400 underline underline-offset-4">Choose another situation</button></div>

    <form onSubmit={(event) => void buildPlan(event)} className={`${panel} grid gap-4 sm:grid-cols-2`}>
      <label className="text-sm font-medium text-slate-200">Bank
        <select value={bank} onChange={(event) => setBank(event.target.value as BankKey)} className="mt-2 min-h-12 w-full rounded-xl border border-white/10 bg-[#080f18] px-3 text-slate-100">
          <option value="SBI">State Bank of India (SBI)</option><option value="HDFC">HDFC Bank</option><option value="ICICI">ICICI Bank</option><option value="other">Another / unlisted bank</option>
        </select>
      </label>
      <label className="text-sm font-medium text-slate-200">What happened?
        <select value={channel} onChange={(event) => setChannel(event.target.value as Channel)} className="mt-2 min-h-12 w-full rounded-xl border border-white/10 bg-[#080f18] px-3 text-slate-100">{channels.map((item) => <option key={item}>{item}</option>)}</select>
      </label>
      <label className="text-sm font-medium text-slate-200">Transaction date
        <input required type="date" max={reportDate} value={transactionDate} onChange={(event) => setTransactionDate(event.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-white/10 bg-[#080f18] px-3 text-slate-100" />
      </label>
      {bank === 'other' && <>
        <label className="text-sm font-medium text-slate-200">Bank or payment provider name<input required value={otherBank} onChange={(event) => setOtherBank(event.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-white/10 bg-[#080f18] px-3 text-slate-100" /></label>
        <label className="text-sm font-medium text-slate-200 sm:col-span-2">Official website link, if you know it<input type="url" inputMode="url" placeholder="https://…" value={officialPage} onChange={(event) => setOfficialPage(event.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-white/10 bg-[#080f18] px-3 text-slate-100 placeholder:text-slate-600" /></label>
      </>}
      <button type="submit" disabled={!transactionDate || !bankName || (bank === 'other' && !otherBank.trim()) || loading} className={`${actionButton} sm:col-span-2`}>
        {loading ? 'Getting deadline…' : 'Show my ordered plan'} <ArrowRight size={16}/>
      </button>
    </form>

    {plan && <ol className="mt-4 space-y-3">
      <li className={panel}><div className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-rose-300/10 font-mono text-rose-200">1</span><div className="min-w-0 flex-1"><h3 className="font-semibold text-white">Stop the loss with {selectedBank?.label || bankName || 'your bank'}</h3><p className="mt-2 text-sm leading-6 text-slate-300">{selectedBank?.step || channelAction}</p>{channel !== 'Card' && selectedBank && <p className="mt-2 text-sm leading-6 text-slate-400">{channelAction}</p>}
        {officialUrl ? <><SourceLine href={officialUrl} label="Bank contact and fraud-reporting options"/><div className="mt-3 flex flex-wrap gap-2"><a href={officialUrl} target="_blank" rel="noreferrer" className={actionButton}>Open the official page <ExternalLink size={15}/></a><a href={officialUrl} target="_blank" rel="noreferrer" className={secondaryButton}>This looks outdated · report to bank</a></div></> : <><p className="mt-3 text-sm text-amber-100">Use only the bank’s website that you find independently. Do not use any number or link supplied by the caller or message.</p><label className="mt-3 block text-sm text-slate-300">Official page link<input type="url" value={officialPage} onChange={(event) => setOfficialPage(event.target.value)} placeholder="https://…" className="mt-2 min-h-11 w-full rounded-xl border border-white/10 bg-[#080f18] px-3 text-slate-100" /></label>{officialUrl && <a href={officialUrl} target="_blank" rel="noreferrer" className={`${actionButton} mt-3`}>Open the official page <ExternalLink size={15}/></a>}</>}
        <p className="mt-3 flex items-start gap-2 rounded-lg bg-amber-300/[.06] p-3 text-sm leading-6 text-amber-100"><AlertTriangle size={16} className="mt-1 shrink-0"/>Confirm every phone number on the bank’s own site. Ignore numbers sent by SMS or given by callers.</p>
      </div></div></li>

      <li className={panel}><div className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-300/10 font-mono text-emerald-200">2</span><div className="min-w-0 flex-1"><h3 className="font-semibold text-white">Report to 1930 and the cybercrime portal</h3><p className="mt-2 text-sm leading-6 text-slate-300">Call 1930 promptly, then file the report online. Keep the acknowledgement number. Never share an OTP, PIN or password.</p><SourceLine href={cyberSource} label="1930 · Indian Cyber Crime Coordination Centre" number="1930"/><a href={cyberSource} target="_blank" rel="noreferrer" className={`${actionButton} mt-3`}>Open the official cybercrime page <ExternalLink size={15}/></a></div></div></li>

      <li className={panel}><div className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-300/10 font-mono text-emerald-200">3</span><div className="min-w-0 flex-1"><h3 className="font-semibold text-white">Record the bank complaint number and time</h3><p className="mt-2 text-sm leading-6 text-slate-300">Write down the reference exactly as the bank gives it, plus the date and time you reported the issue.</p><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-slate-400">Bank complaint/reference number<input value={complaintNumber} onChange={(event) => setComplaintNumber(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-white/10 bg-[#080f18] px-3 text-sm text-white" /></label><label className="text-xs font-medium text-slate-400">Time reported to bank<input type="datetime-local" value={complaintTime} onChange={(event) => setComplaintTime(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-white/10 bg-[#080f18] px-3 text-sm text-white" /></label></div></div></div></li>

      <li className={panel}><div className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-300/10 font-mono text-emerald-200">4</span><div className="min-w-0 flex-1"><h3 className="font-semibold text-white">Send a written complaint with those details</h3><p className="mt-2 text-sm leading-6 text-slate-300">The draft includes the transaction date, channel, bank reference and report time. Add the grievance email shown on your bank’s official page, or use that page’s complaint form.</p><a href={draftHref} className={`${actionButton} mt-3`}><Mail size={15}/>Open prefilled email draft</a><p className="mt-2 text-xs text-slate-500">This opens your email app. ClearEMI does not send the complaint.</p></div></div></li>

        <li className={panel}><div className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-300/10 font-mono text-emerald-200">5</span><div className="min-w-0 flex-1"><h3 className="font-semibold text-white">Track the reporting window</h3>{loading && <p role="status" className="mt-2 text-sm text-slate-300">Checking the applicable RBI timeline…</p>}{error && <p role="alert" className="mt-2 text-sm text-rose-200">{error}</p>}{timeline && <><p className="mt-2 text-sm leading-6 text-slate-300">{timeline.covered_by_framework ? `${timeline.regime === 'before_2027' ? 'Earlier protection rules' : 'Updated protection rules'} · ${timeline.status.replaceAll('_', ' ')}` : 'This bank is not identified as covered by the configured RBI framework.'}</p><div className="mt-3 flex items-start gap-3 rounded-xl border border-emerald-200/15 bg-emerald-200/[.05] p-4"><CalendarClock className="mt-0.5 text-emerald-200" size={18}/><div><p className="text-sm font-semibold text-white">{!timeline.covered_by_framework ? 'Check the institution’s own customer-protection policy' : timeline.reporting_countdown.value > 0 ? `${timeline.reporting_countdown.value} ${timeline.reporting_countdown.unit} remain in the ${timeline.reporting_countdown.window.replaceAll('_', ' ')} window` : timeline.reporting_countdown.deadline ? `Report by today: ${timeline.reporting_countdown.deadline}` : `The reporting window passed on ${timeline.deadlines.zero_liability_report_by}`}</p><p className="mt-1 text-sm text-slate-300">Zero-liability report date: {timeline.deadlines.zero_liability_report_by}. {timeline.deadlines.limited_liability_report_by ? `Limited-liability window ends ${timeline.deadlines.limited_liability_report_by}. ` : ''}The bank must resolve by {timeline.deadlines.resolution_by}.</p><p className="mt-2 text-sm text-slate-300">{timeline.next_action}</p></div></div>{timeline.compensation && <p className="mt-3 text-xs leading-5 text-slate-400">Possible compensation: 85% of eligible net loss up to ₹25,000 for gross losses up to ₹50,000, once in a lifetime, if all listed requirements are met. It is not guaranteed.</p>}</>}</div></div></li>

      <li className={panel}><div className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-300/10 font-mono text-emerald-200">6</span><div className="min-w-0 flex-1"><h3 className="font-semibold text-white">Escalate to the RBI Ombudsman if needed</h3><p className="mt-2 text-sm leading-6 text-slate-300">First complain to the bank. If it does not reply within 30 days, or its reply is unsatisfactory, you may be able to file with RBI CMS. Complaints should be addressed to the RBI Ombudsman; check eligibility on the source page.</p><SourceLine href={ombudsmanSource} label="RBI Integrated Ombudsman Scheme FAQs"/><a href="https://cms.rbi.org.in/" target="_blank" rel="noreferrer" className={`${actionButton} mt-3`}>Open RBI CMS <ExternalLink size={15}/></a></div></div></li>
    </ol>}
    {plan && <div className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500"><ShieldAlert size={14} className="mt-0.5 shrink-0"/>Sources and contacts can change. If a number or email looks different, open the bank’s own website and confirm before using it.</div>}
  </section>;
}
