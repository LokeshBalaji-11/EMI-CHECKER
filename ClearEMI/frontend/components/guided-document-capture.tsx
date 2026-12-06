'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Eraser, LoaderCircle, RotateCcw, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { ReadAloud } from '@/components/voice-step';

type Box = { x: number; y: number; w: number; h: number };
type PreparedAttachment = { filename: string; content_type: string; size_bytes: number; masked_items: string[]; preview_summary: string; policy_warnings: string[] };
type Props = { name: string; index: number; file: File | null; onPrepared: (file: File, details: PreparedAttachment) => void; onClear: () => void };

export default function GuidedDocumentCapture({ name, index, file, onPrepared, onClear }: Props) {
  const { lang } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<{ x: number; y: number } | null>(null);
  const [original, setOriginal] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState('');
  const [maskUrl, setMaskUrl] = useState('');
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [drawing, setDrawing] = useState<Box | null>(null);
  const [maskMode, setMaskMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [details, setDetails] = useState<PreparedAttachment | null>(null);
  const [docType, setDocType] = useState<'bank_statement' | 'chat_screenshot' | 'loan_agreement'>(() => /sms|message|text|chat|screen/i.test(name) ? 'chat_screenshot' : /agreement|contract|kfs|loan terms/i.test(name) ? 'loan_agreement' : 'bank_statement');

  useEffect(() => {
    if (!original) { setOriginalUrl(''); return; }
    const url = URL.createObjectURL(original); setOriginalUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [original]);
  useEffect(() => {
    if (!file) { setMaskUrl(''); return; }
    const url = URL.createObjectURL(file); setMaskUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const prompt = lang === 'hi'
    ? `दस्तावेज़ ${index + 1}: ${name}। पेज को समतल रखें और रोशनी में पूरी तरह फ्रेम में लें। ज़रूरी निजी जानकारी पर उंगली से काला कवर बनाएं। फिर कवर की जाँच करें। फोटो लेने के लिए कैमरा बटन दबाएं।`
    : lang === 'te'
      ? `పత్రం ${index + 1}: ${name}. పేజీని సమంగా ఉంచి, మంచి వెలుతురులో పూర్తిగా ఫ్రేమ్‌లో పెట్టండి. అవసరం లేని వ్యక్తిగత వివరాలపై నలుపు కవర్ గీయండి. కవర్‌ను తనిఖీ చేసి కెమెరా బటన్ నొక్కండి.`
      : `Document ${index + 1}: ${name}. Lay the page flat and frame all of it in good light. Cover private details that are not needed by dragging over them. Check the covers, then tap the camera button.`;

  const acceptCapture = (next: File | null) => {
    setError(''); setDetails(null); setBoxes([]); setDrawing(null); onClear(); setOriginal(next);
  };
  const openCamera = () => {
    if (inputRef.current) inputRef.current.value = '';
    inputRef.current?.click();
  };

  const point = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) };
  };
  const startMask = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!maskMode) return;
    const p = point(event); if (!p) return;
    event.currentTarget.setPointerCapture(event.pointerId); anchorRef.current = p; setDrawing({ ...p, w: 0, h: 0 });
  };
  const moveMask = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drawing || !anchorRef.current) return;
    const p = point(event); if (!p) return;
    const anchor = anchorRef.current;
    setDrawing({ x: Math.min(anchor.x, p.x), y: Math.min(anchor.y, p.y), w: Math.abs(p.x - anchor.x), h: Math.abs(p.y - anchor.y) });
  };
  const endMask = () => {
    if (drawing && drawing.w > .012 && drawing.h > .012) setBoxes((previous) => [...previous, drawing]);
    anchorRef.current = null; setDrawing(null); setMaskMode(false);
  };

  const prepare = async () => {
    if (!original || !originalUrl) return;
    setBusy(true); setError('');
    try {
      const image = new Image(); image.src = originalUrl;
      await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error('Could not read the camera photo. Retake it and try again.')); });
      const canvas = document.createElement('canvas'); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d'); if (!context) throw new Error('Image preparation is unavailable on this device.');
      context.drawImage(image, 0, 0);
      context.fillStyle = '#050505';
      boxes.forEach((box) => context.fillRect(box.x * canvas.width, box.y * canvas.height, box.w * canvas.width, box.h * canvas.height));
      const mime = original.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('Could not create the covered preview.')), mime, .92));
      const extension = mime === 'image/png' ? '.png' : '.jpg';
      const redacted = new File([blob], `${original.name.replace(/\.[^.]+$/, '') || 'capture'}-covered${extension}`, { type: mime, lastModified: Date.now() });
      // Send only the on-device covered copy to the preparation endpoint.
      const result = await api.attachmentPrepare(redacted, docType, 'EMI_BOUNCE');
      const normalized: PreparedAttachment = {
        ...result,
        policy_warnings: result.policy_warnings || [],
      };
      setDetails(normalized); onPrepared(redacted, normalized);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not prepare this image. Retake it or try again.');
    } finally { setBusy(false); }
  };

  const card = 'rounded-xl border border-white/10 bg-slate-950/70 p-3';
  return <article className={card} aria-label={`Document ${index + 1}: ${name}`}>
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h5 className="text-sm font-semibold text-slate-100">{index + 1}. {name}</h5><p className="mt-1 text-xs text-slate-400">{file ? 'Prepared · ready for your review' : original ? 'Photo taken · cover details before preparing' : 'Waiting for a camera photo'}</p></div><ReadAloud text={prompt} label={lang === 'hi' ? 'निर्देश सुनें' : lang === 'te' ? 'సూచనలు వినండి' : 'Hear camera instructions'} compact/></div>
    <label className="mt-3 block text-xs text-slate-300">What kind of document is this?
      <select value={docType} onChange={(event) => { setDocType(event.target.value as typeof docType); setDetails(null); onClear(); }} className="mt-1 min-h-10 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white"><option value="bank_statement">Passbook / bank statement page</option><option value="chat_screenshot">SMS or message screen</option><option value="loan_agreement">Loan agreement / KFS page</option></select>
    </label>
    <input ref={inputRef} type="file" accept="image/*" capture="environment" aria-label={`Take a camera photo of ${name}`} className="sr-only" onChange={(event) => acceptCapture(event.target.files?.[0] || null)}/>
    {!original && <button type="button" onClick={openCamera} className="mt-3 flex min-h-14 w-full items-center justify-center gap-3 rounded-xl bg-teal-300 px-4 py-3 text-base font-bold text-slate-950 transition hover:bg-teal-200"><Camera size={22}/>Open camera · take photo</button>}
    {original && !file && <>
      <p className="mt-3 rounded-lg border border-amber-300/15 bg-amber-300/[.05] p-3 text-xs leading-5 text-amber-100">Cover account numbers, full ID numbers, phone numbers and unrelated transactions before continuing. Drag over each detail to add a solid cover. The original stays on this device; only the covered copy is sent for preparation.</p>
      <div ref={frameRef} className={`relative mt-3 inline-block max-h-[65vh] max-w-full overflow-hidden rounded-lg border border-slate-700 ${maskMode ? 'cursor-crosshair touch-none' : ''}`} onPointerDown={startMask} onPointerMove={moveMask} onPointerUp={endMask} onPointerCancel={endMask}>
        {/* The capture comes from the local file input; no original photo URL leaves this browser. */}
        {originalUrl && <img src={originalUrl} alt={`Original camera photo of ${name}; draw covers over private details`} className="block max-h-[65vh] max-w-full object-contain" draggable={false}/>}
        {boxes.map((box, boxIndex) => <span key={boxIndex} aria-label={`Cover ${boxIndex + 1}`} className="pointer-events-none absolute bg-black" style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }}/>) }
        {drawing && <span className="pointer-events-none absolute border-2 border-teal-200 bg-black/90" style={{ left: `${drawing.x * 100}%`, top: `${drawing.y * 100}%`, width: `${drawing.w * 100}%`, height: `${drawing.h * 100}%` }}/>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => setMaskMode(true)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-200/20 bg-amber-200/10 px-3 text-sm font-semibold text-amber-100"><Eraser size={16}/>{maskMode ? 'Drag over a detail' : 'Add a cover'}</button><button type="button" onClick={() => setBoxes((previous) => previous.slice(0, -1))} disabled={!boxes.length} className="min-h-11 rounded-xl border border-slate-700 px-3 text-sm text-slate-300 disabled:opacity-40">Undo cover</button><button type="button" onClick={openCamera} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-700 px-3 text-sm text-slate-300"><RotateCcw size={15}/>Retake</button><button type="button" onClick={() => void prepare()} disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-300 px-4 text-sm font-bold text-slate-950 disabled:opacity-50">{busy ? <LoaderCircle className="animate-spin" size={16}/> : <ShieldCheck size={16}/>}Prepare covered preview</button></div>
      {busy && <p role="status" aria-live="polite" className="mt-2 text-sm text-amber-100">Preparing the covered copy. A slow connection can take a little longer; you can retake the photo if preparation times out.</p>}
      <p className="mt-2 text-xs text-slate-400">{boxes.length} private detail{boxes.length === 1 ? '' : 's'} covered on this device.</p>
      {error && <p role="alert" className="mt-2 text-xs text-rose-300">{error}</p>}
    </>}
    {file && details && <div className="mt-3 rounded-lg border border-emerald-300/20 bg-emerald-300/[.04] p-3"><div className="flex items-center gap-2 text-sm font-semibold text-emerald-100"><CheckCircle2 size={17}/>Covered copy prepared</div><p className="mt-1 text-xs leading-5 text-slate-300">{details.preview_summary} · {(file.size / 1024).toFixed(0)} KB</p>{maskUrl && <img src={maskUrl} alt={`Covered preview of ${name}; inspect this image before approving`} className="mt-3 max-h-64 max-w-full rounded-lg border border-slate-700 object-contain"/>}{details.policy_warnings.map((warning) => <p key={warning} className="mt-2 text-xs text-amber-200">{warning}</p>)}<button type="button" onClick={() => { onClear(); setDetails(null); }} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-700 px-3 text-xs text-slate-300"><RotateCcw size={14}/>Retake or change covers</button></div>}
  </article>;
}
