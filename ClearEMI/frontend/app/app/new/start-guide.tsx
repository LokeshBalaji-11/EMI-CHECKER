'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, BadgeAlert, Banknote, Check, ChevronRight,
  CircleDollarSign, FileSearch, ShieldAlert, Sparkles
} from 'lucide-react';
import SafetyCard from '@/components/safety-card';
import VoiceStep from '@/components/voice-step';
import { useI18n } from '@/lib/i18n';
import CheatedWizard from './cheated-wizard';

const verified = '2026-12-05';
const rbi = 'https://www.rbi.org.in/commonman/english/scripts/FAQs.aspx?Id=3407';
const cms = 'https://cms.rbi.org.in/';
const cyber = 'https://i4c.mha.gov.in/ncrp.aspx';

type CaseKey = 'bounced' | 'extra' | 'scam' | 'threat';
type PlanStep = { title: string; action: string; source: string; sourceLabel: string; actionHref?: string; actionLabel?: string };

const plansByLang: Record<'en' | 'hi' | 'te', Record<Exclude<CaseKey, 'threat'>, PlanStep[]>> = {
  en: {
    bounced: [
      { title: 'Check what happened to the payment', action: 'Compare the EMI due date with your bank statement or SMS. Note whether the debit was reversed and save any return-fee entry.', source: rbi, sourceLabel: 'RBI Integrated Ombudsman FAQs' },
      { title: 'Ask the lender to explain the return', action: 'Use the lender’s official app or website to confirm the payment status, the amount due and any fee. Keep the complaint/reference number.', source: rbi, sourceLabel: 'RBI guidance: approach the lender first' },
      { title: 'Escalate if the lender does not resolve it', action: 'First complain to the lender. If there is no reply within 30 days, or you are not satisfied with its reply, submit a complaint through RBI CMS.', source: rbi, sourceLabel: 'RBI Integrated Ombudsman FAQs', actionHref: cms, actionLabel: 'Open RBI CMS' },
    ],
    extra: [
      { title: 'Compare the debit with your loan terms', action: 'Save the statement entry and compare its amount and description with your loan agreement or Key Facts Statement.', source: rbi, sourceLabel: 'RBI Integrated Ombudsman FAQs' },
      { title: 'Ask the lender for a written breakdown', action: 'Contact the lender through its official app or website. Include the date, amount and a copy of the statement line.', source: rbi, sourceLabel: 'RBI guidance: approach the lender first' },
      { title: 'Use RBI’s complaint route if needed', action: 'If no reply arrives within 30 days, or the reply does not resolve the issue, lodge a complaint through RBI CMS.', source: rbi, sourceLabel: 'RBI Integrated Ombudsman FAQs', actionHref: cms, actionLabel: 'Open RBI CMS' },
    ],
    scam: [
      { title: 'Contact your bank or payment provider now', action: 'Use the official app or the number printed on your card. Report the payment as fraud and ask them to block further transactions.', source: cyber, sourceLabel: 'Indian Cyber Crime Coordination Centre' },
      { title: 'Report the cyber financial fraud', action: 'Call 1930 as soon as possible, then file the details on the National Cyber Crime Reporting Portal.', source: cyber, sourceLabel: 'I4C: report on 1930 / NCRP', actionHref: cyber, actionLabel: 'Open cybercrime portal' },
      { title: 'Keep the evidence together', action: 'Save payment receipts, transaction IDs, messages, phone numbers and your bank/report reference.', source: cyber, sourceLabel: 'National Cyber Crime Reporting Portal' },
    ],
  },
  te: {
    bounced: [
      { title: 'చెల్లింపునకు ఏం జరిగిందో తనిఖీ చేయండి', action: 'మీ బ్యాంక్ స్టేట్‌మెంట్ లేదా SMSతో EMI గడువు తేదీని పోల్చండి. రిటర్న్ ఫీజు ఎంట్రీని సేవ్ చేయండి.', source: rbi, sourceLabel: 'RBI అంబుడ్స్‌మన్ FAQలు' },
      { title: 'రుణదాతను వివరణ అడగండి', action: 'చెల్లింపు స్థితి మరియు ఫీజును నిర్ధారించడానికి రుణదాత యొక్క అధికారిక యాప్ లేదా వెబ్‌సైట్‌ను ఉపయోగించండి.', source: rbi, sourceLabel: 'RBI మార్గదర్శకం: ముందుగా రుణదాతను సంప్రదించండి' },
      { title: 'పరిష్కారం కాకపోతే RBIకి ఫిర్యాదు చేయండి', action: '30 రోజుల్లో సమాధానం రాకపోతే, RBI CMS పోర్టల్ ద్వారా ఫిర్యాదు దాఖలు చేయండి.', source: rbi, sourceLabel: 'RBI అంబుడ్స్‌మన్ FAQలు', actionHref: cms, actionLabel: 'RBI CMS తెరవండి' },
    ],
    extra: [
      { title: 'లోన్ నిబంధనలతో డెబిట్‌ను పోల్చండి', action: 'స్టేట్‌మెంట్ ఎంట్రీని సేవ్ చేసి మీ లోన్ అగ్రిమెంట్ లేదా KFSతో పోల్చండి.', source: rbi, sourceLabel: 'RBI అంబుడ్స్‌మన్ FAQలు' },
      { title: 'రాతపూర్వక వివరణ అడగండి', action: 'అధికారిక యాప్ ద్వారా రుణదాతను సంప్రదించి తేదీ, మొత్తం వివరాలను అడగండి.', source: rbi, sourceLabel: 'RBI మార్గదర్శకం' },
      { title: 'అవసరమైతే RBI ఫిర్యాదు మార్గాన్ని ఉపయోగించండి', action: '30 రోజుల్లో స్పందన లేకపోతే RBI CMS ద్వారా ఫిర్యాదు చేయండి.', source: rbi, sourceLabel: 'RBI అంబుడ్స్‌మన్ FAQలు', actionHref: cms, actionLabel: 'RBI CMS తెరవండి' },
    ],
    scam: [
      { title: 'వెంటనే మీ బ్యాంక్‌ను సంప్రదించండి', action: 'అధికారిక యాప్ లేదా కార్డ్ వెనుక ఉన్న నంబర్ ద్వారా మోసపూరిత చెల్లింపును నివేదించండి.', source: cyber, sourceLabel: 'I4C సైబర్ క్రైమ్ కేంద్రం' },
      { title: 'సైబర్ ఆర్థిక మోసాన్ని నివేదించండి', action: 'వెంటనే 1930కి కాల్ చేసి జాతీయ సైబర్ క్రైమ్ పోర్టల్‌లో ఫిర్యాదు చేయండి.', source: cyber, sourceLabel: 'I4C: 1930 / NCRP', actionHref: cyber, actionLabel: 'సైబర్ క్రైమ్ పోర్టల్ తెరవండి' },
      { title: 'ఆధారాలన్నింటినీ భద్రపరచండి', action: 'చెల్లింపు రసీదులు, లావాదేవీ IDలు మరియు సందేశాలను సేవ్ చేయండి.', source: cyber, sourceLabel: 'నేషనల్ సైబర్ క్రైమ్ పోర్టల్' },
    ],
  },
  hi: {
    bounced: [
      { title: 'जांचें कि भुगतान का क्या हुआ', action: 'अपनी बैंक स्टेटमेंट या SMS से EMI देय तिथि का मिलान करें और रिटर्न शुल्क की प्रविष्टि सुरक्षित रखें।', source: rbi, sourceLabel: 'RBI लोकपाल FAQ' },
      { title: 'ऋणदाता से स्पष्टीकरण मांगें', action: 'भुगतान स्थिति और शुल्क की पुष्टि के लिए ऋणदाता के आधिकारिक ऐप या वेबसाइट का उपयोग करें।', source: rbi, sourceLabel: 'RBI मार्गदर्शन' },
      { title: 'समाधान न होने पर RBI में शिकायत करें', action: '30 दिनों के भीतर उत्तर न मिलने पर RBI CMS पोर्टल के माध्यम से शिकायत दर्ज करें।', source: rbi, sourceLabel: 'RBI लोकपाल FAQ', actionHref: cms, actionLabel: 'RBI CMS खोलें' },
    ],
    extra: [
      { title: 'लोन शर्तों से डेबिट की तुलना करें', action: 'स्टेटमेंट प्रविष्टि को सहेजें और अपने लोन समझौते या KFS से तुलना करें।', source: rbi, sourceLabel: 'RBI लोकपाल FAQ' },
      { title: 'ऋणदाता से लिखित विवरण मांगें', action: 'आधिकारिक ऐप के माध्यम से ऋणदाता से संपर्क करें और तिथि व राशि का विवरण भेजें।', source: rbi, sourceLabel: 'RBI मार्गदर्शन' },
      { title: 'ज़रूरत पड़ने पर RBI शिकायत मार्ग अपनाएं', action: '30 दिनों में समाधान न होने पर RBI CMS पर शिकायत दर्ज करें।', source: rbi, sourceLabel: 'RBI लोकपाल FAQ', actionHref: cms, actionLabel: 'RBI CMS खोलें' },
    ],
    scam: [
      { title: 'तुरंत अपने बैंक से संपर्क करें', action: 'आधिकारिक ऐप या कार्ड पर दिए नंबर से धोखाधड़ी की रिपोर्ट करें और लेनदेन ब्लॉक कराएं।', source: cyber, sourceLabel: 'I4C साइबर क्राइम केंद्र' },
      { title: 'साइबर वित्तीय धोखाधड़ी की रिपोर्ट करें', action: 'जल्द से जल्द 1930 पर कॉल करें और राष्ट्रीय साइबर अपराध पोर्टल पर विवरण दर्ज करें।', source: cyber, sourceLabel: 'I4C: 1930 / NCRP', actionHref: cyber, actionLabel: 'साइबर क्राइम पोर्टल खोलें' },
      { title: 'सभी सबूत सुरक्षित रखें', action: 'भुगतान रसीदें, ट्रांजेक्शन ID और संदेश सुरक्षित रखें।', source: cyber, sourceLabel: 'राष्ट्रीय साइबर अपराध पोर्टल' },
    ],
  },
};

export default function StartGuide({ onOpenAudit }: { onOpenAudit: () => void }) {
  const { lang, t } = useI18n();
  const [selected, setSelected] = useState<CaseKey | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [planVisible, setPlanVisible] = useState(false);
  const [done, setDone] = useState<number[]>([]);
  const [hasReviewedStatement, setHasReviewedStatement] = useState(false);
  const [voiceAnswer, setVoiceAnswer] = useState('');
  const [readbackAnswer, setReadbackAnswer] = useState('');
  const [readbackConfirmed, setReadbackConfirmed] = useState(false);
  const [stepVoiceText, setStepVoiceText] = useState<Record<number, string>>({});

  const cases: { id: CaseKey; title: string; detail: string; icon: typeof Banknote; color: string; iconBg: string }[] = [
    {
      id: 'bounced',
      title: t('caseBouncedTitle', 'My EMI bounced'),
      detail: t('caseBouncedDetail', 'A payment failed or a return fee appeared.'),
      icon: Banknote,
      color: 'border-[#14B8A6]/40 hover:border-[#14B8A6] hover:bg-[#0D9488]/10',
      iconBg: 'text-[#14B8A6] bg-[#0D9488]/15 border border-[#14B8A6]/30',
    },
    {
      id: 'extra',
      title: t('caseExtraTitle', 'They charged me extra'),
      detail: t('caseExtraDetail', 'A fee or debit does not match what you expected.'),
      icon: CircleDollarSign,
      color: 'border-amber-500/40 hover:border-amber-400 hover:bg-amber-500/10',
      iconBg: 'text-amber-400 bg-amber-500/15 border border-amber-400/30',
    },
    {
      id: 'scam',
      title: t('caseScamTitle', 'I paid a scammer'),
      detail: t('caseScamDetail', 'You sent money or shared payment details.'),
      icon: BadgeAlert,
      color: 'border-[#F43F5E]/40 hover:border-[#F43F5E] hover:bg-[#E11D48]/10',
      iconBg: 'text-[#FB7185] bg-[#E11D48]/15 border border-[#F43F5E]/30',
    },
    {
      id: 'threat',
      title: t('caseThreatTitle', 'Someone is threatening me'),
      detail: t('caseThreatDetail', 'A caller or collector is frightening or pressuring you.'),
      icon: ShieldAlert,
      color: 'border-orange-500/40 hover:border-orange-400 hover:bg-orange-500/10',
      iconBg: 'text-orange-400 bg-orange-500/15 border border-orange-400/30',
    },
  ];

  const spokenQuestion = (id: CaseKey, index: number) => {
    if (lang === 'hi') return ({ bounced: ['क्या EMI का भुगतान आपके खाते से निकला था?', 'क्या स्टेटमेंट में रिटर्न या लेट फीस दिख रही है?'], extra: ['अतिरिक्त राशि फीस थी, EMI डेबिट थी या कुछ और?', 'क्या आपके पास तुलना के लिए लोन की शर्तें या KFS है?'], scam: ['क्या आपके खाते या वॉलेट से पैसे गए?', 'क्या आपने बैंक या भुगतान सेवा से उसके आधिकारिक ऐप या नंबर पर संपर्क किया?'], threat: ['क्या आप अभी तुरंत खतरे में हैं?', 'क्या कोई भरोसेमंद वयस्क या व्यक्ति आपके पास रह सकता है?'] } as Record<CaseKey, string[]>)[id][index];
    if (lang === 'te') return ({ bounced: ['EMI చెల్లింపు మీ ఖాతా నుండి వెళ్లిందా?', 'స్టేట్‌మెంట్‌లో రిటర్న్ లేదా ఆలస్య రుసుము కనిపిస్తున్నదా?'], extra: ['అదనపు మొత్తం రుసుమా, EMI డెబిట్‌నా, లేక మరేదైనా?', 'పోల్చడానికి మీ వద్ద రుణ నిబంధనలు లేదా KFS ఉన్నాయా?'], scam: ['మీ ఖాతా లేదా వాలెట్ నుండి డబ్బు వెళ్లిందా?', 'అధికారిక యాప్ లేదా నంబర్ ద్వారా బ్యాంకును సంప్రదించారా?'], threat: ['మీరు ఇప్పుడు తక్షణ ప్రమాదంలో ఉన్నారా?', 'మీతో ఉండగల నమ్మకమైన పెద్దవారు లేదా వ్యక్తి ఉన్నారా?'] } as Record<CaseKey, string[]>)[id][index];
    return ({ bounced: ['Has the payment actually left your account?', 'Can you see a return or late fee on the statement?'], extra: ['Is the extra amount a fee, an added EMI debit, or something else?', 'Do you have the loan terms or Key Facts Statement (KFS) to compare?'], scam: ['Did money leave your account or wallet?', 'Have you contacted your bank or payment provider through its official app or number?'], threat: ['Are you in immediate danger right now?', 'Is there a trusted adult or someone nearby who can stay with you?'] } as Record<CaseKey, string[]>)[id][index];
  };

  const localizedOptions = (id: CaseKey, qIdx: number): string[] => {
    if (id === 'threat' && qIdx === 0) return [t('ansYesRightNow'), t('ansNo')];
    if (id === 'extra' && qIdx === 0) return [t('ansFee'), t('ansEmiDebit'), t('ansNotSure')];
    if (id === 'scam' && qIdx === 1) return [t('ansYes'), t('ansNotYet')];
    if (id === 'bounced' || id === 'threat') return [t('ansYes'), t('ansNoNotSure')];
    return [t('ansYes'), t('ansNo')];
  };

  const localizedCase = (id: CaseKey) => cases.find((c) => c.id === id)?.title || '';
  const affirmative = (text: string) => /^(yes|yeah|correct|confirm|done)(?:[.!?\s]|$)/i.test(text.trim()) || /(हो|हाँ|हां|सही|ठीक|कर दिया|అవును|సరే|సరైనది|పూర్తి|చేశాను)/i.test(text);
  const localizedStepDonePrompt = lang === 'hi' ? 'इस चरण को पूरा किया? बोलें हाँ या नीचे लिखें।' : lang === 'te' ? 'ఈ దశ పూర్తయిందా? అవును అని చెప్పండి లేదా కింద టైప్ చేయండి.' : 'Have you completed this step? Say done or type below.';

  const restart = () => {
    setSelected(null); setAnswers([]); setQuestionIndex(0); setPlanVisible(false);
    setDone([]); setVoiceAnswer(''); setReadbackAnswer(''); setReadbackConfirmed(false); setStepVoiceText({});
  };

  const choose = (id: CaseKey) => {
    setSelected(id); setAnswers([]); setQuestionIndex(0);
    setPlanVisible(id === 'threat' || id === 'scam'); setDone([]);
    setVoiceAnswer(''); setReadbackAnswer(''); setReadbackConfirmed(id === 'scam'); setStepVoiceText({});
  };

  const submitAnswer = (answer: string) => {
    const nextAnswers = [...answers, answer];
    setAnswers(nextAnswers);
    setVoiceAnswer('');
    if (selected === 'threat' && (answer === t('ansYesRightNow') || questionIndex >= 1)) {
      setPlanVisible(true);
    } else if (questionIndex >= 1) {
      setPlanVisible(true);
      setReadbackConfirmed(false);
    } else {
      setQuestionIndex(questionIndex + 1);
    }
  };

  const currentStage = !selected ? 1 : !planVisible ? 2 : 3;
  const card = 'rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-5';
  const button = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0D9488] px-5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#0F766E] disabled:opacity-40 cursor-pointer';
  const secondary = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#0F1623] px-4 text-xs font-medium text-slate-200 transition-colors duration-150 hover:border-[#38BDF8]/50 cursor-pointer';

  return (
    <main id="main-content" className="min-h-screen bg-[#090D16] text-slate-100">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/app" className="inline-flex items-center gap-2 text-xs font-semibold text-[#06B6D4] hover:text-cyan-300">
            <ArrowLeft size={15} /> {t('backToDashboard')}
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#6366F1]/35 bg-[#6366F1]/15 px-3 py-1 font-mono-code text-[10px] font-semibold text-indigo-200">
            <Sparkles size={12} className="text-[#06B6D4]" /> {t('helperModeLabel')}
          </span>
        </div>

        {/* Step Progress Indicator */}
        <div className="mt-6 grid grid-cols-3 gap-2">
          {[1, 2, 3].map((step) => (
            <div key={step} className={`h-1.5 rounded-full transition-colors duration-200 ${currentStage >= step ? 'bg-gradient-to-r from-[#0D9488] to-[#14B8A6]' : 'bg-white/10'}`} />
          ))}
        </div>

        <p className="mt-6 font-mono-code text-xs font-semibold uppercase tracking-[0.2em] text-[#06B6D4]">{t('newEyebrow')}</p>
        <h1 className="font-display mt-2 text-4xl font-extrabold uppercase tracking-tight text-white sm:text-5xl">{t('newWhatHappened')}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">{t('newSubtitle')}</p>

        {!selected && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {cases.map(({ id, title, detail, icon: Icon, color, iconBg }, idx) => (
              <motion.button
                key={id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                whileHover={{ y: -3 }}
                onClick={() => choose(id)}
                className={`rounded-2xl border bg-[#0F1D38]/90 p-6 text-left transition-[border-color,background-color,transform] duration-150 cursor-pointer ${color}`}
              >
                <span className="flex items-center justify-between">
                  <span className={`grid size-11 place-items-center rounded-xl ${iconBg}`}><Icon size={20} /></span>
                  <ChevronRight className="text-slate-400" size={18} />
                </span>
                <span className="mt-5 block text-lg font-bold text-white">{title}</span>
                <span className="mt-1 block text-sm text-slate-300">{detail}</span>
              </motion.button>
            ))}
            <Link
              href="/app/debits"
              className="sm:col-span-2 rounded-xl border border-[#14B8A6]/30 hover:border-[#14B8A6] bg-[#0F1623] p-5 text-left transition-[border-color,background-color] duration-150 flex items-center justify-between gap-4"
            >
              <div>
                <span className="block text-base font-bold text-white">{t('whoIsTakingMoneyTitle', 'Who is taking money from my account?')}</span>
                <span className="mt-1 block text-xs text-slate-300">{t('whoIsTakingMoneyDetail', 'Inspect recurring debits, see who charged bounce fees, and follow a no-visit plan.')}</span>
              </div>
              <ChevronRight className="text-[#14B8A6] shrink-0" size={18} />
            </Link>
          </div>
        )}

        {selected && !planVisible && (
          <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={`${card} mt-8`}>
            <button onClick={restart} className="mb-5 text-xs font-medium text-[#06B6D4] hover:underline cursor-pointer">{t('chooseDiffSituation')}</button>
            <div className="font-mono-code text-xs font-semibold text-[#F43F5E]">{localizedCase(selected)} · {questionIndex + 1} / 2</div>
            <h2 className="mt-3 text-xl font-bold text-white">{spokenQuestion(selected, questionIndex)}</h2>
            <div className="mt-4">
              <VoiceStep
                prompt={lang === 'hi' ? 'अपना जवाब बोलें या टाइप करें।' : lang === 'te' ? 'మీ సమాధానం చెప్పండి లేదా టైప్ చేయండి.' : 'Speak or type your answer.'}
                value={voiceAnswer}
                onChange={setVoiceAnswer}
                placeholder={lang === 'hi' ? 'अपना जवाब लिखें' : lang === 'te' ? 'మీ సమాధానాన్ని టైప్ చేయండి' : 'Type your answer'}
                readText={spokenQuestion(selected, questionIndex)}
                readLabel={lang === 'hi' ? 'सवाल सुनें' : lang === 'te' ? 'ప్రశ్న వినండి' : 'Hear this question'}
              />
              {voiceAnswer.trim() && (
                <button type="button" onClick={() => submitAnswer(voiceAnswer.trim())} className={`${button} mt-3`}>
                  {lang === 'hi' ? 'जवाब के साथ आगे बढ़ें' : lang === 'te' ? 'సమాధానంతో కొనసాగండి' : 'Continue with this answer'}<ArrowRight size={15} />
                </button>
              )}
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              {localizedOptions(selected, questionIndex).map((answer) => (
                <button key={answer} onClick={() => submitAnswer(answer)} className={secondary}>
                  {answer} <ArrowRight size={14} />
                </button>
              ))}
            </div>
          </motion.section>
        )}

        {selected && planVisible && selected !== 'threat' && !readbackConfirmed && (
          <section className="mt-8 rounded-2xl border border-[#06B6D4]/30 bg-[#0F1D38]/90 p-5 sm:p-6">
            <p className="font-mono-code text-xs font-semibold uppercase tracking-[0.16em] text-[#06B6D4]">{t('readBackLabel')}</p>
            <h2 className="mt-2 text-xl font-bold text-white">{t('reviewHeard')}</h2>
            <div className="mt-3 rounded-xl border border-white/10 bg-[#0B162C]/80 p-4">
              <p className="text-lg font-semibold text-white">{localizedCase(selected)}</p>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-300">
                {answers.map((answer, index) => <li key={index}>{answer}</li>)}
              </ol>
            </div>
            <VoiceStep
              prompt={lang === 'hi' ? 'क्या यह सही है? हाँ बोलें, या पुष्टि करने के लिए नीचे टाइप करें।' : lang === 'te' ? 'ఇది సరైనదా? అవును అని చెప్పండి లేదా కింద టైప్ చేసి నిర్ధారించండి.' : 'Is this correct? Say yes, or type your confirmation below.'}
              value={readbackAnswer}
              onChange={(value) => { setReadbackAnswer(value); if (affirmative(value)) setReadbackConfirmed(true); }}
              placeholder={lang === 'hi' ? 'हाँ लिखें' : lang === 'te' ? 'అవును అని టైప్ చేయండి' : 'Type yes to confirm'}
              readText={`${localizedCase(selected)}. ${answers.join('. ')}`}
              readLabel={lang === 'hi' ? 'विवरण सुनें' : lang === 'te' ? 'వివరాలు వినండి' : 'Hear details read back'}
            />
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" onClick={() => setReadbackConfirmed(true)} className={button}>
                {lang === 'hi' ? 'मैंने जाँच लिया — आगे बढ़ें' : lang === 'te' ? 'నేను తనిఖీ చేశాను — కొనసాగండి' : 'I reviewed this — continue'} <ArrowRight size={15} />
              </button>
              <button type="button" onClick={() => { setPlanVisible(false); setQuestionIndex(0); setAnswers([]); setReadbackAnswer(''); }} className={secondary}>
                {lang === 'hi' ? 'जवाब बदलें' : lang === 'te' ? 'సమాధానాలు మార్చండి' : 'Change answers'}
              </button>
            </div>
          </section>
        )}

        {selected === 'scam' && planVisible && <CheatedWizard onRestart={restart} />}

        {selected && planVisible && selected !== 'threat' && selected !== 'scam' && readbackConfirmed && (
          <section className="mt-8">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono-code text-xs font-semibold uppercase tracking-[0.18em] text-[#10B981]">{t('yourOrderedPlan')}</p>
                <h2 className="mt-2 text-2xl font-bold text-white">{localizedCase(selected)}</h2>
              </div>
              <button onClick={restart} className="text-sm text-[#06B6D4] hover:underline cursor-pointer">{t('startOver')}</button>
            </div>
            <ol className="space-y-3">
              {(plansByLang[lang] || plansByLang.en)[selected].map((step, index) => (
                <li key={step.title} className={card}>
                  <div className="flex gap-4">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#06B6D4]/15 font-mono-code text-sm font-bold text-[#06B6D4]">
                      {done.includes(index) ? <Check size={17} /> : String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-white">{step.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-300">{step.action}</p>
                      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                        <a href={step.source} target="_blank" rel="noreferrer" className="text-[#06B6D4] underline underline-offset-4">{step.sourceLabel}</a>
                        <span className="text-slate-500">Verified: {verified}</span>
                      </div>
                      <div className="mt-4">
                        <VoiceStep
                          compact
                          prompt={localizedStepDonePrompt}
                          value={stepVoiceText[index] || ''}
                          onChange={(value) => { setStepVoiceText((p) => ({ ...p, [index]: value })); if (affirmative(value)) setDone((p) => p.includes(index) ? p : [...p, index]); }}
                          placeholder={lang === 'hi' ? 'पूरा लिखें' : lang === 'te' ? 'పూర్తయింది అని టైప్ చేయండి' : 'Type done when finished'}
                          readText={`${step.title}. ${step.action}`}
                          readLabel={lang === 'hi' ? 'चरण सुनें' : lang === 'te' ? 'దశ వినండి' : 'Read this step'}
                        />
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button onClick={() => setDone((prev) => prev.includes(index) ? prev.filter((item) => item !== index) : [...prev, index])} className={secondary}>
                          {done.includes(index) ? t('markedDone') : t('markStepDone')} {done.includes(index) && <Check size={14} />}
                        </button>
                        {step.actionHref && <a href={step.actionHref} target="_blank" rel="noreferrer" className={button}>{step.actionLabel}<ArrowRight size={15} /></a>}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-5 flex flex-wrap gap-3">
              <button onClick={() => setHasReviewedStatement(true)} className={button}>
                <FileSearch size={16} />{t('reviewStatementBtn')}<ArrowRight size={15} />
              </button>
              <button onClick={restart} className={secondary}>{t('chooseDiffSituation')}</button>
            </div>
            {hasReviewedStatement && (
              <div className={`${card} mt-4`}>
                <button onClick={onOpenAudit} className={button}>{t('openStatementReview')}<ArrowRight size={15} /></button>
              </div>
            )}
          </section>
        )}

        {selected === 'threat' && planVisible && (
          <div className="mt-8">
            <SafetyCard />
            <button onClick={restart} className={`${secondary} mt-4`}>{t('chooseDiffSituation')}</button>
          </div>
        )}
      </motion.div>
    </main>
  );
}
