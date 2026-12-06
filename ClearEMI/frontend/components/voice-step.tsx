'use client';

import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, UsersRound } from 'lucide-react';
import { useI18n, type Language } from '@/lib/i18n';

type SpeechRecognitionResultLike = { isFinal: boolean; 0: { transcript: string } };
type SpeechRecognitionEventLike = { resultIndex: number; results: ArrayLike<SpeechRecognitionResultLike> };
type SpeechRecognitionLike = {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number;
  onstart: (() => void) | null; onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null; onend: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
};
type VoiceWindow = Window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };

const languageNames: Record<Language, string> = { en: 'English', hi: 'हिन्दी', te: 'తెలుగు' };
const speechLocales: Record<Language, string> = { en: 'en-IN', hi: 'hi-IN', te: 'te-IN' };

function containsSecret(text: string) {
  return /\b(?:otp|one[- ]time password|pin|password|passcode|cvv|cvc)\b|ओटीपी|पिन|पासवर्ड|ఓటీపీ|పిన్|పాస్‌వర్డ్/i.test(text);
}

function detectLanguage(text: string, fallback: Language): Language {
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[A-Za-z]/.test(text)) return 'en';
  return fallback;
}

export function ReadAloud({ text, label = 'Read aloud', compact = false }: { text: string; label?: string; compact?: boolean }) {
  const { lang } = useI18n();
  const speak = () => {
    if (!('speechSynthesis' in window) || !text.trim()) return;
    if (containsSecret(text)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLocales[lang]; utterance.rate = 0.82;
    window.speechSynthesis.speak(utterance);
  };
  return <button type="button" onClick={speak} disabled={!text.trim() || containsSecret(text)} className={`inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 px-3 text-xs font-semibold text-slate-200 transition hover:bg-white/[.06] disabled:opacity-40 ${compact ? 'min-h-9' : ''}`}><Volume2 size={15}/>{label}</button>;
}

export default function VoiceStep({ prompt, value, onChange, placeholder = 'Speak or type your answer', compact = false, readText, readLabel = 'Read this step' }: { prompt: string; value: string; onChange: (value: string) => void; placeholder?: string; compact?: boolean; readText?: string; readLabel?: string }) {
  const { lang, setLang } = useI18n();
  const [listening, setListening] = useState(false);
  const [caption, setCaption] = useState('');
  const [notice, setNotice] = useState('');
  const [helperMode, setHelperMode] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const slowTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (slowTimer.current) window.clearTimeout(slowTimer.current);
    recognitionRef.current?.abort();
  }, []);

  const speak = (text: string) => {
    if (!('speechSynthesis' in window) || !text.trim()) return;
    if (containsSecret(text)) { setNotice('Read-aloud paused because the text mentions a private security code.'); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLocales[lang]; utterance.rate = 0.82;
    window.speechSynthesis.speak(utterance);
  };

  const stopListening = () => {
    if (slowTimer.current) window.clearTimeout(slowTimer.current);
    slowTimer.current = null;
    recognitionRef.current?.stop();
    setListening(false);
  };

  const startListening = () => {
    setNotice(''); setCaption('');
    const Recognition = (window as VoiceWindow).SpeechRecognition || (window as VoiceWindow).webkitSpeechRecognition;
    if (!Recognition) { setNotice('Microphone speech is not available in this browser. Type your answer below.'); return; }
    try {
      const recognition = new Recognition();
      recognition.lang = speechLocales[lang]; recognition.continuous = false; recognition.interimResults = true; recognition.maxAlternatives = 1;
      recognition.onstart = () => { setListening(true); setNotice('Listening. You can stop at any time.'); };
      recognition.onresult = (event) => {
        let interim = ''; let finalText = '';
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const result = event.results[index];
          if (result.isFinal) finalText += result[0].transcript;
          else interim += result[0].transcript;
        }
        setCaption(interim || finalText);
        if (finalText.trim()) {
          if (containsSecret(finalText)) { setNotice('Please do not say private security codes. No transcript was added; type a safe answer instead.'); setCaption(''); return; }
          const detected = detectLanguage(finalText, lang);
          if (detected !== lang) { setLang(detected); setNotice(`${languageNames[detected]} detected. You can change the language below.`); }
          onChange([value.trim(), finalText.trim()].filter(Boolean).join(' '));
          setCaption(finalText.trim());
        }
      };
      recognition.onerror = (event) => {
        setListening(false);
        setNotice(event.error === 'not-allowed' || event.error === 'service-not-allowed' ? 'Microphone permission was denied. Type your answer below.' : event.error === 'network' ? 'Speech recognition is taking too long or the network is unavailable. Type your answer below.' : 'Could not hear that clearly. Type your answer below.');
      };
      recognition.onend = () => { setListening(false); if (slowTimer.current) window.clearTimeout(slowTimer.current); slowTimer.current = null; };
      recognitionRef.current = recognition;
      recognition.start();
      slowTimer.current = window.setTimeout(() => {
        if (recognitionRef.current === recognition) {
          recognition.stop(); setListening(false);
          setNotice('Speech is taking a while. Continue by typing below, or try the microphone again.');
        }
      }, 10_000);
    } catch {
      setListening(false); setNotice('The microphone could not start. Type your answer below.');
    }
  };

  return <div className={`rounded-2xl border border-white/10 bg-slate-950/75 ${compact ? 'p-3' : 'p-4 sm:p-5'}`}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="text-xs font-semibold uppercase tracking-wide text-teal-200">Voice or typing</p><p className="mt-1 text-sm text-slate-200">{prompt}</p></div>
      <label className="flex items-center gap-2 text-xs text-slate-300">Language<select aria-label="Voice language" value={lang} onChange={(event) => setLang(event.target.value as Language)} className="min-h-10 rounded-lg border border-slate-700 bg-slate-900 px-2 text-sm text-white"><option value="en">English</option><option value="hi">हिन्दी</option><option value="te">తెలుగు</option></select></label>
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button type="button" onClick={listening ? stopListening : startListening} aria-label={listening ? 'Stop listening' : 'Start speaking'} className={`grid size-16 shrink-0 place-items-center rounded-full text-white shadow-lg transition focus-visible:outline focus-visible:outline-4 focus-visible:outline-teal-200 ${listening ? 'bg-rose-600 shadow-rose-700/25' : 'bg-teal-500 shadow-teal-700/25 hover:bg-teal-400'}`}>
        {listening ? <MicOff size={26}/> : <Mic size={28}/>}
      </button>
      <div className="min-w-[190px] flex-1"><div className="flex h-9 items-center gap-1.5" role="img" aria-label={listening ? 'Voice waveform active' : 'Microphone ready'}>{Array.from({ length: 15 }, (_, index) => <span key={index} className={`w-1.5 rounded-full ${listening ? 'animate-pulse bg-teal-300' : 'bg-slate-700'}`} style={{ height: listening ? `${10 + (index % 5) * 5}px` : '8px', animationDelay: `${index * 45}ms` }}/>)}</div><p aria-live="polite" className="min-h-5 text-xs text-slate-400">{listening ? 'Listening…' : 'Tap the large mic, or type below.'}</p></div>
      {readText && <ReadAloud text={readText} label={readLabel} compact/>}
    </div>
    {caption && <p aria-live="polite" className="mt-2 rounded-lg border border-teal-300/20 bg-teal-300/[.06] p-3 text-sm text-teal-50"><span className="mr-2 text-[10px] font-bold uppercase tracking-wide text-teal-200">Live caption</span>{caption}</p>}
    <label className="mt-3 block text-xs font-medium text-slate-400"><span>Type or edit your answer</span><textarea rows={compact ? 2 : 3} value={value} onChange={(event) => { const next = event.target.value; setNotice(''); const detected = detectLanguage(next, lang); if (next.trim() && detected !== lang) setLang(detected); onChange(next); }} placeholder={placeholder} className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm leading-6 text-slate-100 outline-none placeholder:text-slate-600 focus:border-teal-300"/></label>
    {notice && <p role="status" className="mt-2 text-xs leading-5 text-amber-200">{notice}</p>}
    <p className="mt-2 text-[10px] leading-4 text-slate-500">ClearEMI does not upload audio. Your browser’s speech feature may process audio online. Never say a one-time code, PIN or password; type instead if you prefer.</p>
    <button type="button" onClick={() => setHelperMode((current) => !current)} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs font-medium text-slate-300 hover:bg-white/[.05]"><UsersRound size={14}/>{helperMode ? 'Helper mode on' : 'Same-device helper mode'}</button>
    {helperMode && <p className="mt-2 rounded-lg border border-teal-300/20 bg-teal-300/[.05] p-3 text-xs leading-5 text-teal-50">Hand this device to someone you trust. Ask them to review the words and values with you before either of you confirms.</p>}
  </div>;
}
