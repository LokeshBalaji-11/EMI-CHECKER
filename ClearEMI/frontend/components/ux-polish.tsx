'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { AlertTriangle, Check, Copy, Loader2, Moon, Sun, X } from 'lucide-react';

/**
 * Top GPU-accelerated scroll progress bar driven by scaleX transform.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 z-50 h-[3px] origin-left bg-gradient-to-r from-[#06B6D4] via-[#10B981] to-[#F43F5E] pointer-events-none will-change-transform"
    />
  );
}

interface CopyButtonProps {
  value: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
  onCopyError?: (message: string) => void;
}

/**
 * Accessible copy-to-clipboard button with timed confirmation feedback.
 */
export function CopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  className = '',
  onCopyError,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = value;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'absolute';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      onCopyError?.('Unable to copy to clipboard. Please copy the text manually.');
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? `${copiedLabel}: ${label}` : label}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono-code text-[11px] font-semibold whitespace-nowrap transition-[background-color,border-color,color] duration-150 cursor-pointer ${
        copied
          ? 'border-[#10B981]/50 bg-[#10B981]/15 text-[#10B981]'
          : 'border-white/15 bg-white/5 text-slate-300 hover:border-[#06B6D4]/50 hover:text-white'
      } ${className}`}
    >
      {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </button>
  );
}

/**
 * Inline spinner for async actions.
 */
export function LoadingSpinner({ label = 'Loading' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2" role="status" aria-live="polite">
      <Loader2 size={14} className="animate-spin text-current" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

/**
 * Pulse skeleton placeholder for async content states.
 */
export function SkeletonBlock({ className = 'h-4 w-full' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-white/10 ${className}`} />;
}

interface StickyErrorBannerProps {
  message: string | null;
  onDismiss: () => void;
}

/**
 * Dismissible sticky error alert banner for validation, upload, or runtime errors.
 */
export function StickyErrorBanner({ message, onDismiss }: StickyErrorBannerProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="sticky top-16 z-30 border-b border-[#F43F5E]/40 bg-[#4C0519]/95 px-5 py-2.5 text-rose-100 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 text-xs sm:text-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <AlertTriangle size={16} className="shrink-0 text-[#FB7185]" aria-hidden="true" />
          <p className="truncate font-medium">{message}</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error alert"
          className="shrink-0 rounded-lg border border-rose-400/30 p-1 text-rose-200 hover:bg-rose-500/20 hover:text-white transition-colors cursor-pointer"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

interface ThemeToggleProps {
  theme: 'dark' | 'light';
  onToggle: () => void;
}

/**
 * Accessible dark/light theme toggle button with clear state indicator.
 */
export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isLight = theme === 'light';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isLight}
      aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
      title={isLight ? 'Light theme active · Switch to dark' : 'Dark theme active · Switch to light'}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-[background-color,border-color,color] duration-150 cursor-pointer ${
        isLight
          ? 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
          : 'border-white/15 bg-[#0F1D38] text-slate-200 hover:border-[#06B6D4]/50 hover:text-white'
      }`}
    >
      {isLight ? (
        <Sun size={14} className="text-amber-500" aria-hidden="true" />
      ) : (
        <Moon size={14} className="text-[#06B6D4]" aria-hidden="true" />
      )}
      <span className="hidden xl:inline font-mono-code text-[11px] uppercase">
        {isLight ? 'Light' : 'Dark'}
      </span>
    </button>
  );
}
