'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { AlertTriangle, ArrowLeft, ArrowRight, FileImage, Link2, ShieldAlert, Volume2 } from 'lucide-react';
import { api, handleApiError } from '@/lib/api';
import { useI18n, type Language } from '@/lib/i18n';

type Mode = 'text' | 'link' | 'screenshot';
type FraudResult = { risk_score: number; risk_level: string; reasons: string[]; reason_codes?: string[] };
type NativeDetector = { detect: (source: ImageBitmap) => Promise<Array<{ rawValue: string }>> };
type OCRWindow = Window & { TextDetector?: new () => NativeDetector };

const copy = {
  en: {
    back: 'Back to ClearEMI', eyebrow: 'Pause before you pay', title: 'Check before I pay', intro: 'Check a recovery message, payment request or link before taking action. This check looks for warning signs; it cannot prove who sent a message or confirm a payment is safe.',
    modes: { text: 'Text or SMS', link: 'A link', screenshot: 'Screenshot' }, textLabel: 'Paste the full message', textPlaceholder: 'Paste the message or SMS here…', linkLabel: 'Paste the link exactly as it appeared', linkPlaceholder: 'https://…', screenshotLabel: 'Choose a screenshot', screenshotHint: 'PNG, JPG or WebP · up to 8 MB. Text is read on this device when your browser supports it.', sender: 'Sender name or SMS ID (optional)', senderPlaceholder: 'For example: AD-HDFCBK-T', senderHint: 'Sender IDs are compared only when the curated directory has a listed ID. An unlisted ID is inconclusive.', language: 'Language', linksChecked: 'Links checked', check: 'Check for warning signs', checking: 'Checking…', errorImage: 'Please choose an image under 8 MB.',
    ocrReady: 'Text found on your device. Review it before checking.', ocrNone: 'No text could be read from this image. Type or paste the visible message below.', ocrUnsupported: 'Image reading is not available in this browser. Type or paste the visible message below; the image stays on this device.',
    red: 'Red flags found', some: 'Some warning signs', none: 'No red flags found (still confirm with your lender)', why: 'Why this needs attention', noReasons: 'No obvious warning signs were detected in what you shared.', reminder: 'Before paying or sharing details, talk to a trusted adult and confirm with your lender through its official app or a number from your loan papers. Do not use an unexpected payment link.', voice: 'Read this result aloud', note: 'This is a warning-sign check, not proof that a message is genuine or a link is safe. Never share an OTP, PIN, password or card security code.', slow: 'This is taking longer than usual. Keep this page open; if your connection drops, the request will time out and you can try again.',
    reasons: {
      malformed_link: 'A link could not be read clearly. Open your lender’s app or type its official address yourself.', obscured_link: 'The link uses a shortened or encoded address, so its destination is hard to verify.', lookalike_domain: 'The link does not use one of the lender’s listed official domains.', unknown_link: 'The link is not in the curated lender directory. Confirm it with your lender before opening it.', insecure_link: 'The link does not use an encrypted HTTPS connection.', urgent_payment: 'The message pressures you to pay quickly.', threatening_language: 'The message uses threats or intimidation to force a payment.', account_threat: 'The message threatens to block or suspend an account unless you act.', credential_request: 'The message asks for a one-time code, PIN, password or card security detail. Never share these.', remote_access_request: 'The message asks you to install an app or give someone remote access to your device.', sender_id_mismatch: 'The sender ID does not match a sender ID listed for the named lender.',
    },
  },
  hi: {
    back: 'ClearEMI पर वापस जाएँ', eyebrow: 'भुगतान करने से पहले रुकें', title: 'भुगतान से पहले जाँचें', intro: 'भुगतान करने से पहले रिकवरी संदेश, भुगतान अनुरोध या लिंक में चेतावनी के संकेत जाँचें। यह जाँच प्रेषक की पहचान या भुगतान की सुरक्षा की पुष्टि नहीं कर सकती।',
    modes: { text: 'मैसेज या SMS', link: 'लिंक', screenshot: 'स्क्रीनशॉट' }, textLabel: 'पूरा संदेश पेस्ट करें', textPlaceholder: 'यहाँ संदेश या SMS पेस्ट करें…', linkLabel: 'जैसा मिला था वैसा ही लिंक पेस्ट करें', linkPlaceholder: 'https://…', screenshotLabel: 'स्क्रीनशॉट चुनें', screenshotHint: 'PNG, JPG या WebP · अधिकतम 8 MB। समर्थित ब्राउज़र में टेक्स्ट इसी डिवाइस पर पढ़ा जाएगा।', sender: 'भेजने वाले का नाम या SMS ID (ज़रूरी नहीं)', senderPlaceholder: 'उदाहरण: AD-HDFCBK-T', senderHint: 'भेजने वाले की ID तभी मिलाई जाएगी जब वह जाँची हुई सूची में हो। सूची में नहीं मिली ID की पुष्टि नहीं हो सकती।', language: 'भाषा', linksChecked: 'जाँचे गए लिंक', check: 'चेतावनी के संकेत जाँचें', checking: 'जाँच हो रही है…', errorImage: '8 MB से छोटी तस्वीर चुनें।',
    ocrReady: 'इस डिवाइस पर टेक्स्ट मिला। जाँच से पहले इसे देखें।', ocrNone: 'तस्वीर से टेक्स्ट नहीं पढ़ा जा सका। नीचे दिख रहा संदेश लिखें या पेस्ट करें।', ocrUnsupported: 'इस ब्राउज़र में तस्वीर पढ़ना उपलब्ध नहीं है। नीचे दिख रहा संदेश लिखें या पेस्ट करें; तस्वीर इसी डिवाइस पर रहती है।',
    red: 'खतरे के संकेत मिले', some: 'कुछ चेतावनी संकेत', none: 'कोई स्पष्ट खतरे का संकेत नहीं मिला (फिर भी अपने ऋणदाता से पुष्टि करें)', why: 'ध्यान देने के कारण', noReasons: 'आपके साझा किए गए पाठ में स्पष्ट चेतावनी संकेत नहीं मिले।', reminder: 'भुगतान या जानकारी साझा करने से पहले किसी भरोसेमंद बड़े से बात करें और ऋणदाता के आधिकारिक ऐप या ऋण के कागज़ों पर दिए नंबर से पुष्टि करें। अनजान भुगतान लिंक का उपयोग न करें।', voice: 'यह नतीजा सुनें', note: 'यह चेतावनी संकेतों की जाँच है; इससे संदेश असली या लिंक सुरक्षित साबित नहीं होता। OTP, PIN, पासवर्ड या कार्ड सुरक्षा कोड कभी साझा न करें।', slow: 'जाँच में सामान्य से अधिक समय लग रहा है। यह पेज खुला रखें; कनेक्शन टूटने पर अनुरोध रुक जाएगा और आप फिर कोशिश कर सकते हैं।',
    reasons: {
      malformed_link: 'लिंक को ठीक से पढ़ा नहीं जा सका। ऋणदाता का ऐप खोलें या उसका आधिकारिक पता खुद टाइप करें।', obscured_link: 'लिंक छोटा या छिपा हुआ है, इसलिए उसका असली पता जाँचना मुश्किल है।', lookalike_domain: 'लिंक ऋणदाता की सूची में दिए आधिकारिक डोमेन का उपयोग नहीं करता।', unknown_link: 'यह लिंक ऋणदाता की सूची में नहीं है। खोलने से पहले ऋणदाता से पुष्टि करें।', insecure_link: 'लिंक एन्क्रिप्टेड HTTPS का उपयोग नहीं करता।', urgent_payment: 'संदेश जल्दी भुगतान करने का दबाव डालता है।', threatening_language: 'संदेश भुगतान करवाने के लिए धमकी या डर का उपयोग करता है।', account_threat: 'संदेश कार्रवाई न करने पर खाता रोकने या बंद करने की धमकी देता है।', credential_request: 'संदेश OTP, PIN, पासवर्ड या कार्ड सुरक्षा जानकारी माँगता है। इसे साझा न करें।', remote_access_request: 'संदेश ऐप इंस्टॉल करने या डिवाइस का रिमोट एक्सेस देने को कहता है।', sender_id_mismatch: 'भेजने वाले की ID ऋणदाता की सूची में दी ID से मेल नहीं खाती।',
    },
  },
  te: {
    back: 'ClearEMI కి తిరిగి వెళ్ళండి', eyebrow: 'చెల్లించే ముందు ఆగండి', title: 'నేను చెల్లించే ముందు తనిఖీ చేయండి', intro: 'చర్య తీసుకునే ముందు రికవరీ సందేశం, చెల్లింపు అభ్యర్థన లేదా లింక్‌ను తనిఖీ చేయండి. ఈ తనిఖీ హెచ్చరిక సంకేతాల కోసం చూస్తుంది.',
    modes: { text: 'టెక్స్ట్ లేదా SMS', link: 'లింక్', screenshot: 'స్క్రీన్‌షాట్' }, textLabel: 'పూర్తి సందేశాన్ని పేస్ట్ చేయండి', textPlaceholder: 'ఇక్కడ సందేశం లేదా SMS పేస్ట్ చేయండి…', linkLabel: 'లింక్‌ను ఉన్నది ఉన్నట్లుగా పేస్ట్ చేయండి', linkPlaceholder: 'https://…', screenshotLabel: 'స్క్రీన్‌షాట్ ఎంచుకోండి', screenshotHint: 'PNG, JPG లేదా WebP · గరిష్టంగా 8 MB.', sender: 'పంపినవారి పేరు లేదా SMS ID (ఐచ్ఛికం)', senderPlaceholder: 'ఉదాహరణ: AD-HDFCBK-T', senderHint: 'రుణదాత డైరెక్టరీలో ఉన్నట్లయితే మాత్రమే పంపినవారి ID సరిపోల్చబడుతుంది.', language: 'భాష', linksChecked: 'తనిఖీ చేసిన లింక్‌లు', check: 'హెచ్చరిక సంకేతాలను తనిఖీ చేయండి', checking: 'తనిఖీ చేస్తోంది…', errorImage: 'దయచేసి 8 MB కంటే తక్కువ ఉన్న చిత్రాన్ని ఎంచుకోండి.',
    ocrReady: 'మీ పరికరంలో టెక్స్ట్ కనుగొనబడింది. తనిఖీ చేసే ముందు సమీక్షించండి.', ocrNone: 'ఈ చిత్రం నుండి టెక్స్ట్ చదవలేకపోయాము. దిగువన సందేశాన్ని టైప్ చేయండి.', ocrUnsupported: 'ఈ బ్రౌజర్‌లో చిత్రం చదవడం అందుబాటులో లేదు.',
    red: 'ప్రమాద సంకేతాలు కనిపించాయి', some: 'కొన్ని హెచ్చరిక సంకేతాలు', none: 'ప్రమాద సంకేతాలు కనిపించలేదు (అయినా రుణదాతతో నిర్ధారించండి)', why: 'దీనికి ఎందుకు శ్రద్ధ అవసరం', noReasons: 'మీరు పంచుకున్న దానిలో స్పష్టమైన హెచ్చరిక సంకేతాలు లేవు.', reminder: 'చెల్లించే ముందు మీ రుణదాత యొక్క అధికారిక యాప్ ద్వారా నిర్ధారించుకోండి. అనూహ్య చెల్లింపు లింక్‌లను ఉపయోగించవద్దు.', voice: 'ఈ ఫలితాన్ని బిగ్గరగా చదవండి', note: 'OTP, PIN, పాస్‌వర్డ్ లేదా కార్డ్ భద్రతా కోడ్‌ను ఎప్పుడూ షేర్ చేయవద్దు.', slow: 'సాధారణం కంటే ఎక్కువ సమయం పడుతోంది. దయచేసి వేచి ఉండండి.',
    reasons: {
      malformed_link: 'లింక్ స్పష్టంగా చదవలేకపోయాము. అధికారిక యాప్‌ను తెరవండి.', obscured_link: 'లింక్ కుదించబడింది లేదా దాచబడింది.', lookalike_domain: 'లింక్ రుణదాత యొక్క అధికారిక డొమైన్‌ను ఉపయోగించడం లేదు.', unknown_link: 'ఈ లింక్ రుణదాత డైరెక్టరీలో లేదు.', insecure_link: 'లింక్ సురక్షిత HTTPS కనెక్షన్‌ను ఉపయోగించడం లేదు.', urgent_payment: 'త్వరగా చెల్లించాలని సందేశం ఒత్తిడి చేస్తోంది.', threatening_language: 'చెల్లింపు కోసం సందేశం బెదిరింపులను ఉపయోగిస్తోంది.', account_threat: 'ఖాతాను బ్లాక్ చేస్తామని సందేశం బెదిరిస్తోంది.', credential_request: 'సందేశం OTP, PIN లేదా పాస్‌వర్డ్ అడుగుతోంది. షేర్ చేయవద్దు.', remote_access_request: 'యాప్ ఇన్‌స్టాల్ చేయమని లేదా రిమోట్ యాక్సెస్ ఇవ్వమని అడుగుతోంది.', sender_id_mismatch: 'పంపినవారి ID రుణదాత ID తో సరిపోలడం లేదు.',
    },
  },
} as const;

function extractUrls(value: string) {
  return [...value.matchAll(/(?:https?:\/\/|www\.)[^\s<>"']+/gi)].map((match) => match[0].replace(/[),.;!?]+$/, ''));
}

export default function FraudCheckPage() {
  const { lang: language, setLang: setLanguage } = useI18n();
  const [mode, setMode] = useState<Mode>('text');
  const [message, setMessage] = useState('');
  const [link, setLink] = useState('');
  const [sender, setSender] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [notice, setNotice] = useState('');
  const [result, setResult] = useState<FraudResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState('');
  const t = copy[language] || copy.en;

  useEffect(() => () => { if (imageUrl) URL.revokeObjectURL(imageUrl); }, [imageUrl]);

  const detectedUrls = useMemo(() => [...new Set([...extractUrls(message), ...extractUrls(link)])], [message, link]);
  const classification = !result ? null : result.risk_score >= 50 ? 'red' : result.risk_score >= 20 ? 'some' : 'none';
  const reasons = result?.reason_codes?.length
    ? result.reason_codes.map((code) => t.reasons[code as keyof typeof t.reasons] || result.reasons[0]).filter(Boolean)
    : result?.reasons || [];

  const handleScreenshot = async (file?: File) => {
    setResult(null); setError(''); setNotice('');
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 8 * 1024 * 1024) { setError(t.errorImage); return; }
    setImageUrl(URL.createObjectURL(file));
    const Detector = (window as OCRWindow).TextDetector;
    if (!Detector) { setNotice(t.ocrUnsupported); return; }
    try {
      const bitmap = await createImageBitmap(file);
      const found = await new Detector().detect(bitmap);
      bitmap.close();
      const text = found.map((item) => item.rawValue.trim()).filter(Boolean).join('\n');
      if (text) { setMessage(text); setNotice(t.ocrReady); }
      else setNotice(t.ocrNone);
    } catch {
      setNotice(t.ocrNone);
    }
  };

  const handleCheck = async (event: React.FormEvent) => {
    event.preventDefault();
    const content = mode === 'link' ? link.trim() : message.trim();
    if (!content && detectedUrls.length === 0) { setError(language === 'hi' ? 'पहले संदेश या लिंक जोड़ें।' : 'Add a message or link first.'); return; }
    setLoading(true); setSlow(false); setError(''); setResult(null);
    const slowTimer = window.setTimeout(() => setSlow(true), 5000);
    try {
      const response = await api.fraudMessage({ message: content, sender: sender.trim(), urls: detectedUrls });
      setResult(response as FraudResult);
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      window.clearTimeout(slowTimer);
      setLoading(false);
      setSlow(false);
    }
  };

  const readResult = () => {
    if (!result || !classification || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const title = classification === 'red' ? t.red : classification === 'some' ? t.some : t.none;
    const reminder = classification === 'none' ? t.reminder : t.note;
    const utterance = new SpeechSynthesisUtterance([title, ...reasons, reminder].join('. '));
    utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.speak(utterance);
  };

  const panel = 'rounded-xl border border-slate-400/[0.12] bg-[#0F1623] p-5 sm:p-6';
  const input = 'w-full rounded-lg border border-white/10 bg-[#090D16] px-3.5 py-2.5 text-sm text-slate-100 outline-none transition-colors duration-150 placeholder:text-slate-400 focus:border-[#38BDF8]';
  const action = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 text-xs font-semibold text-slate-950 transition-colors duration-150 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer';

  return (
    <main id="main-content" className="min-h-screen bg-[#090D16] text-slate-100">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mx-auto max-w-3xl"
      >
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-[#06B6D4] transition"><ArrowLeft size={16}/>{t.back}</Link>
          <label className="flex items-center gap-2 text-xs text-slate-400">{t.language}<select value={language} onChange={(event) => setLanguage(event.target.value as Language)} className="rounded-lg border border-white/10 bg-[#0B1326] px-2.5 py-2 text-slate-200"><option value="en">English</option><option value="hi">हिन्दी</option><option value="te">తెలుగు</option></select></label>
        </div>

        <header className="mt-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-200/15 bg-amber-200/[0.06] px-3 py-1.5 text-xs font-medium text-amber-100"><ShieldAlert size={14}/>{t.eyebrow}</div>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{t.title}</h1>
          <p className="mt-3 text-sm leading-7 text-slate-400">{t.intro}</p>
        </header>

        <form onSubmit={handleCheck} className={`${panel} mt-7`}>
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-black/20 p-1.5">
            {(['text', 'link', 'screenshot'] as Mode[]).map((item) => <button key={item} type="button" onClick={() => { setMode(item); setResult(null); setError(''); }} className={`min-h-10 rounded-lg px-2 text-xs font-medium transition sm:text-sm ${mode === item ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'}`}>{t.modes[item]}</button>)}
          </div>

          {mode === 'text' && <div className="mt-6"><label htmlFor="message-text" className="mb-2 block text-sm font-medium text-slate-200">{t.textLabel}</label><textarea id="message-text" rows={7} value={message} onChange={(event) => { setMessage(event.target.value); setResult(null); }} placeholder={t.textPlaceholder} className={`${input} resize-y leading-6`} /></div>}
          {mode === 'link' && <div className="mt-6"><label htmlFor="message-link" className="mb-2 block text-sm font-medium text-slate-200">{t.linkLabel}</label><div className="relative"><Link2 className="absolute left-3.5 top-3.5 text-slate-400" size={17} aria-hidden="true"/><input id="message-link" type="text" inputMode="url" value={link} onChange={(event) => { setLink(event.target.value); setResult(null); }} placeholder={t.linkPlaceholder} className={`${input} pl-10`} /></div></div>}
          {mode === 'screenshot' && <div className="mt-6">
            <label htmlFor="message-screenshot" className="mb-2 block text-sm font-medium text-slate-200">{t.screenshotLabel}</label>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-black/15 px-4 py-7 text-center transition hover:border-emerald-200/35"><FileImage size={22} className="text-emerald-200"/><span className="text-sm font-medium text-slate-200">{t.screenshotLabel}</span><span className="text-xs text-slate-400">{t.screenshotHint}</span><input id="message-screenshot" type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => void handleScreenshot(event.target.files?.[0])}/></label>
            {imageUrl && <img src={imageUrl} alt="Screenshot selected for local text reading" className="mt-4 max-h-72 max-w-full rounded-xl border border-white/10 object-contain"/>}
            {notice && <p role="status" className="mt-3 text-sm text-slate-300">{notice}</p>}
            <div className="mt-5"><label htmlFor="screenshot-text" className="mb-2 block text-sm font-medium text-slate-200">{t.textLabel}</label><textarea id="screenshot-text" rows={6} value={message} onChange={(event) => { setMessage(event.target.value); setResult(null); }} placeholder={t.textPlaceholder} className={`${input} resize-y leading-6`} /></div>
          </div>}

          <div className="mt-5"><label htmlFor="sender-id" className="mb-2 block text-sm font-medium text-slate-200">{t.sender}</label><input id="sender-id" value={sender} onChange={(event) => { setSender(event.target.value); setResult(null); }} placeholder={t.senderPlaceholder} className={input}/><p className="mt-2 text-xs text-slate-400">{t.senderHint}</p></div>
          {error && <p role="alert" className="mt-4 rounded-xl border border-rose-300/20 bg-rose-300/[0.06] p-3 text-sm text-rose-200">{error}</p>}
          <button type="submit" aria-live="polite" aria-busy={loading} disabled={loading} className={`${action} mt-6 w-full`}>{loading ? t.checking : t.check}<ArrowRight size={16}/></button>
          {slow && <p role="status" aria-live="polite" className="mt-3 text-sm leading-6 text-amber-100">{t.slow}</p>}
        </form>

        {result && classification && <section aria-live="polite" className={`${panel} mt-5 border-l-4 ${classification === 'red' ? 'border-l-rose-400' : classification === 'some' ? 'border-l-amber-300' : 'border-l-slate-400'}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-slate-400">{language === 'hi' ? 'जाँच का नतीजा' : 'Check result'}</p><h2 className={`mt-2 text-xl font-semibold ${classification === 'red' ? 'text-rose-200' : classification === 'some' ? 'text-amber-100' : 'text-slate-100'}`}>{classification === 'red' ? t.red : classification === 'some' ? t.some : t.none}</h2></div>
            {'speechSynthesis' in window && <button type="button" onClick={readResult} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.05]"><Volume2 size={15}/>{t.voice}</button>}
          </div>
          <div className="mt-5 rounded-xl border border-white/[0.07] bg-black/15 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-[.12em] text-slate-400">{classification === 'none' ? (language === 'hi' ? 'जाँच में' : 'Check notes') : t.why}</h3>
            {reasons.length ? <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-200">{reasons.map((reason, index) => <li key={`${index}-${reason}`}>{reason}</li>)}</ul> : <p className="mt-3 text-sm leading-6 text-slate-300">{t.noReasons}</p>}
            {detectedUrls.length > 0 && <div className="mt-4 border-t border-white/[0.07] pt-3"><p className="text-xs font-medium text-slate-400">{t.linksChecked}</p><ul className="mt-2 space-y-1 break-all text-xs text-slate-300">{detectedUrls.map((checkedUrl) => <li key={checkedUrl}>{checkedUrl}</li>)}</ul></div>}
          </div>
          <p className="mt-4 flex items-start gap-2 text-sm leading-6 text-slate-200"><AlertTriangle size={16} className="mt-1 shrink-0 text-amber-200"/>{classification === 'none' ? t.reminder : t.note}</p>
          {classification !== 'none' && <p className="mt-3 text-sm leading-6 text-slate-400">{t.reminder}</p>}
        </section>}

        <p className="mx-auto mt-6 max-w-2xl text-center text-xs leading-5 text-slate-400">{t.note}</p>
      </motion.div>
    </main>
  );
}
