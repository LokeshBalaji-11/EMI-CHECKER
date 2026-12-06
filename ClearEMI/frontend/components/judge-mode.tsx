'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Clock3, FileCheck2, Mail, Play, RotateCcw, Volume2 } from 'lucide-react';

type ReplyKind = 'documents' | 'refund';

const sampleAudio = {
  te: {
    name: 'తెలుగు', locale: 'te-IN',
    text: 'నా EMI చెల్లింపు ఖాతా నుండి విజయవంతంగా వెళ్లింది. అయినా స్టేట్‌మెంట్‌లో రిటర్న్ ఫీజు కనిపించింది. దయచేసి ఈ ఛార్జీని పరిశీలించండి.',
  },
  hi: {
    name: 'हिन्दी', locale: 'hi-IN',
    text: 'मेरी EMI का भुगतान खाते से सफलतापूर्वक हुआ। फिर भी स्टेटमेंट में रिटर्न फीस दिखी। कृपया इस शुल्क की जांच करें।',
  },
} as const;

const simulatedReplies: Record<ReplyKind, { subject: string; body: string }> = {
  documents: { subject: 'Please send two documents', body: 'To review this request, please send a passbook page showing the payment and the relevant page of your loan agreement. This is a simulated lender reply.' },
  refund: { subject: 'We can refund ₹590', body: 'We reviewed the sample case and can refund ₹590 for the return fee. This is a simulated offer. No real refund or lender contact is involved.' },
};

function DemoLabel() {
  return <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/25 bg-amber-200/[.08] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[.16em] text-amber-100">Simulated</span>;
}

export default function JudgeMode() {
  const [statementReviewed, setStatementReviewed] = useState(false);
  const [sent, setSent] = useState(false);
  const [replyReady, setReplyReady] = useState(false);
  const [replyKind, setReplyKind] = useState<ReplyKind | null>(null);
  const [documentsAdded, setDocumentsAdded] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [audioNotice, setAudioNotice] = useState('Audio uses your browser’s built-in speech voice. If playback is unavailable, use the Telugu and Hindi transcripts below. No microphone is used.');
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => { if (timerRef.current) window.clearTimeout(timerRef.current); }, []);
  useEffect(() => {
    const speech = window.speechSynthesis;
    if (!speech || typeof speech.speak !== 'function') setAudioNotice('This browser does not provide speech playback. Use the Telugu and Hindi transcripts below; no microphone is needed.');
  }, []);

  const playSample = (lang: keyof typeof sampleAudio) => {
    const speech = window.speechSynthesis;
    if (!speech || typeof speech.speak !== 'function') { setAudioNotice('Spoken audio is unavailable in this browser. The Telugu and Hindi sample transcripts are shown above.'); return; }
    setAudioNotice('');
    speech.cancel();
    const utterance = new SpeechSynthesisUtterance(sampleAudio[lang].text);
    utterance.lang = sampleAudio[lang].locale;
    utterance.rate = .86;
    speech.speak(utterance);
  };

  const simulateSend = () => {
    if (!statementReviewed || sent) return;
    setSent(true);
    timerRef.current = window.setTimeout(() => setReplyReady(true), 3000);
  };

  const reset = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    window.speechSynthesis?.cancel();
    setStatementReviewed(false); setSent(false); setReplyReady(false); setReplyKind(null); setDocumentsAdded(false); setCompleted(false);
  };

  return <main id="main-content" className="min-h-screen bg-[#080f18] px-5 py-8 text-[#edf3f4] sm:px-8 sm:py-12">
    <div className="mx-auto max-w-5xl">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="inline-flex min-h-10 items-center gap-2 rounded-lg text-sm text-slate-400 hover:text-white"><ArrowLeft size={16}/>ClearEMI home</Link>
        <Link href="/" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-teal-200/30 bg-teal-200/[.06] px-4 text-xs font-semibold text-teal-100"><span className="size-2 rounded-full bg-teal-300"/>Judge Mode · on <span className="text-slate-400">· Exit</span></Link>
      </header>

      <section className="mt-8 rounded-3xl border border-teal-200/15 bg-[radial-gradient(ellipse_at_top_left,rgba(45,212,191,.12),transparent_55%),#0d1720] p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-2"><DemoLabel/><span className="text-xs font-medium text-slate-400">No login · no microphone · no Google · no real email</span></div>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Try the full EMI complaint loop</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300">Review a sample statement, listen to either language sample, then watch a simulated message and lender reply appear. Everything on this page is fictional and stays in this page state.</p>
        <div className="mt-5 flex flex-wrap gap-2 text-xs text-slate-400"><span className="rounded-lg border border-white/10 bg-black/20 px-3 py-2">1 · Listen and review</span><span className="rounded-lg border border-white/10 bg-black/20 px-3 py-2">2 · Simulate send</span><span className="rounded-lg border border-white/10 bg-black/20 px-3 py-2">3 · Choose a simulated reply</span></div>
      </section>

      <section className="mt-5 grid gap-5 lg:grid-cols-[.82fr_1.18fr]">
        <div className="space-y-5">
          <article className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center gap-2"><Volume2 size={17} className="text-teal-200"/><h2 className="text-base font-semibold text-white">Sample statement</h2><DemoLabel/></div>
            <p className="mt-2 text-xs leading-5 text-slate-400">Fictional lender · account ending 1234 · sample only</p>
            <div className="mt-4 space-y-2 text-sm"><div className="grid grid-cols-[1fr_auto] gap-3 rounded-xl border border-white/10 bg-slate-950/70 p-3"><span><strong className="block text-slate-100">05 Sep 2026</strong><span className="text-xs text-slate-400">EMI debit · successful</span></span><strong className="text-slate-100">−₹5,000</strong></div><div className="grid grid-cols-[1fr_auto] gap-3 rounded-xl border border-rose-200/15 bg-rose-200/[.04] p-3"><span><strong className="block text-slate-100">06 Sep 2026</strong><span className="text-xs text-slate-400">Return fee · under review</span></span><strong className="text-rose-100">−₹590</strong></div></div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2"><button type="button" onClick={() => playSample('te')} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-teal-200/20 bg-teal-200/[.05] px-3 text-sm font-semibold text-teal-50 hover:bg-teal-200/10"><Play size={15}/>తెలుగు audio · simulated</button><button type="button" onClick={() => playSample('hi')} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-teal-200/20 bg-teal-200/[.05] px-3 text-sm font-semibold text-teal-50 hover:bg-teal-200/10"><Play size={15}/>हिन्दी audio · simulated</button></div>
            <div className="mt-3 space-y-2 text-xs leading-5 text-slate-400"><p><strong className="text-slate-300">తెలుగు:</strong> {sampleAudio.te.text}</p><p><strong className="text-slate-300">हिन्दी:</strong> {sampleAudio.hi.text}</p></div>
            {audioNotice && <p role="status" className="mt-2 text-xs text-amber-200">{audioNotice}</p>}
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-slate-950/60 p-3 text-xs leading-5 text-slate-300"><input type="checkbox" checked={statementReviewed} onChange={(event) => setStatementReviewed(event.target.checked)} disabled={sent} className="mt-0.5 size-4 accent-teal-300"/><span>I reviewed the sample statement and understand this is a simulation.</span></label>
          </article>

          <article className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center gap-2"><Mail size={17} className="text-indigo-200"/><h2 className="text-base font-semibold text-white">Simulated mailbox</h2><DemoLabel/></div>
            <p className="mt-2 text-xs leading-5 text-slate-400">The preview below is made in this browser. No email service is connected.</p>
            {!sent ? <div className="mt-4 rounded-xl border border-dashed border-slate-700 p-4 text-xs leading-5 text-slate-400">Your simulated sent message will appear here after you start the walkthrough.</div> : <div className="mt-4 rounded-xl border border-indigo-200/20 bg-indigo-200/[.04] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-indigo-50">Sent · Formal review request</strong><DemoLabel/></div><p className="mt-2 text-xs text-slate-300">To: grievance@sample-lender.example</p><p className="mt-1 text-xs text-slate-400">Subject: Please review sample return fee · account ending 1234</p><p className="mt-3 text-xs leading-5 text-slate-400">I am asking you to review the ₹590 return fee shown in the sample statement. The EMI debit line is marked successful. Please explain the fee and let me know the next step.</p><p className="mt-3 text-[10px] text-indigo-200/80">SIMULATED SENT MESSAGE · NOT DELIVERED</p></div>}
            {sent && <div aria-live="polite" className="mt-3 rounded-xl border border-white/10 bg-slate-950/60 p-3 text-xs text-slate-300">{replyReady ? <span className="inline-flex items-center gap-2"><CheckCircle2 size={15} className="text-teal-200"/>A simulated lender reply arrived after 3 seconds.</span> : <span className="inline-flex items-center gap-2"><Clock3 size={15} className="text-amber-200"/>Waiting 3 seconds for simulated reply…</span>}</div>}
          </article>
        </div>

        <div className="space-y-5">
          <article className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-teal-200">Walkthrough</p><h2 className="mt-1 text-lg font-semibold text-white">Send a sample, then review the reply</h2></div><DemoLabel/></div>
            {!sent ? <><p className="mt-3 text-sm leading-6 text-slate-300">The sample email is shown before this button. It uses only fictional details and a reserved <code className="rounded bg-black/30 px-1 text-teal-100">.example</code> address.</p><button type="button" onClick={simulateSend} disabled={!statementReviewed} className="mt-5 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-teal-300 px-5 text-base font-bold text-slate-950 transition hover:bg-teal-200 disabled:cursor-not-allowed disabled:opacity-40"><Mail size={18}/>Simulate sending sample email<ArrowRight size={17}/></button><p className="mt-2 text-center text-xs text-slate-400">This button changes only the simulated mailbox below.</p></> : !replyReady ? <div className="mt-5 rounded-xl border border-amber-200/15 bg-amber-200/[.04] p-4 text-sm text-amber-100">Your sample email is in the simulated Sent folder. The simulated reply will appear in 3 seconds.</div> : <>
              {!replyKind ? <><p className="mt-3 text-sm leading-6 text-slate-300">Choose either simulated lender response. Both stay in this demo.</p><div className="mt-4 grid gap-3 sm:grid-cols-2">{(Object.keys(simulatedReplies) as ReplyKind[]).map((kind) => <button key={kind} type="button" onClick={() => setReplyKind(kind)} className="rounded-xl border border-white/10 bg-slate-950/60 p-4 text-left transition hover:border-teal-200/30 hover:bg-teal-200/[.04]"><span className="flex items-center justify-between gap-2"><strong className="text-sm text-white">{kind === 'documents' ? 'Document request' : 'Refund offer'}</strong><DemoLabel/></span><span className="mt-3 block text-xs leading-5 text-slate-400">{simulatedReplies[kind].body}</span><span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-teal-100">Open this reply<ArrowRight size={14}/></span></button>)}</div></> : <div className="mt-4 rounded-xl border border-teal-200/20 bg-teal-200/[.04] p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><span className="text-[10px] font-bold uppercase tracking-[.16em] text-teal-200">Inbox · simulated reply</span><h3 className="mt-1 font-semibold text-white">{simulatedReplies[replyKind].subject}</h3></div><DemoLabel/></div><p className="mt-3 text-sm leading-6 text-slate-300">{simulatedReplies[replyKind].body}</p>{replyKind === 'documents' ? <><p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">Two sample documents requested</p><div className="mt-2 grid gap-2 sm:grid-cols-2"><div className={`rounded-lg border p-3 text-xs ${documentsAdded ? 'border-emerald-200/20 bg-emerald-200/[.04] text-emerald-100' : 'border-white/10 bg-slate-950/60 text-slate-300'}`}>{documentsAdded && <Check size={13} className="mr-1 inline"/>}Sample passbook page</div><div className={`rounded-lg border p-3 text-xs ${documentsAdded ? 'border-emerald-200/20 bg-emerald-200/[.04] text-emerald-100' : 'border-white/10 bg-slate-950/60 text-slate-300'}`}>{documentsAdded && <Check size={13} className="mr-1 inline"/>}Sample loan agreement page</div></div><p className="mt-3 text-[11px] leading-5 text-slate-400">These are checklist examples only. No files, photos, or real documents are loaded.</p>{!documentsAdded ? <button type="button" onClick={() => setDocumentsAdded(true)} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-teal-200/20 px-4 text-sm font-semibold text-teal-50 hover:bg-teal-200/[.06]"><FileCheck2 size={16}/>Add both simulated documents</button> : <button type="button" onClick={() => setCompleted(true)} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-300 px-4 text-sm font-bold text-slate-950 hover:bg-teal-200">Complete simulated document reply<ArrowRight size={15}/></button>}</> : <><div className="mt-4 rounded-xl border border-emerald-200/20 bg-emerald-200/[.04] p-4"><p className="text-xs uppercase tracking-wide text-emerald-200">Sample amount offered</p><p className="mt-1 text-2xl font-bold text-white">₹590</p><p className="mt-1 text-[11px] text-slate-400">Offer shown for this simulation only.</p></div>{!completed ? <button type="button" onClick={() => setCompleted(true)} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-300 px-4 text-sm font-bold text-slate-950 hover:bg-teal-200">Mark sample refund reviewed<CheckCircle2 size={15}/></button> : <p className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-100"><CheckCircle2 size={17}/>Sample refund marked reviewed. Nothing was claimed or transferred.</p>}</>}{completed && <div role="status" className="mt-4 rounded-xl border border-emerald-200/20 bg-emerald-200/[.05] p-3 text-sm text-emerald-100"><CheckCircle2 size={16} className="mr-2 inline"/>Simulation complete. No email was sent and no real account was changed.</div>}<button type="button" onClick={() => { setReplyKind(null); setDocumentsAdded(false); setCompleted(false); }} className="mt-4 block min-h-9 text-xs text-slate-400 underline underline-offset-4 hover:text-white">Back to both simulated replies</button></div>}
              <button type="button" onClick={reset} className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-300 hover:bg-white/[.04]"><RotateCcw size={14}/>Restart simulation</button>
            </>}
          </article>

          <aside className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5"><div className="flex items-center gap-2"><FileCheck2 size={16} className="text-indigo-200"/><h2 className="text-sm font-semibold text-white">What Judge Mode does</h2></div><ul className="mt-3 space-y-2 text-xs leading-5 text-slate-400"><li>Uses a fictional statement and a reserved sample email address.</li><li>Plays browser text-to-speech for Telugu or Hindi; it never listens to you.</li><li>Shows both simulated lender replies; select either one to complete a short walkthrough.</li><li>Does not use Google, a backend, a microphone, a camera, or a real mailbox.</li></ul><div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3 text-[11px] text-slate-400"><Clock3 size={13} aria-hidden="true"/>Designed to finish in under 3 minutes</div></aside>
        </div>
      </section>
    </div>
  </main>;
}
