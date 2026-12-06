'use client';

import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const LETTERS = 'CLEAREMI'.split('');

export default function Preloader() {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('clearemi_preloaded')) {
        const hideId = requestAnimationFrame(() => setVisible(false));
        return () => cancelAnimationFrame(hideId);
      }
    } catch {
      // Ignore restricted storage
    }

    const start = performance.now();
    const duration = 1250; // Stage 1-3 complete by ~1.25s, exit dissolve finishes at ~1.4s

    let rafId: number;
    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (pct < 100) {
        rafId = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          setVisible(false);
          try {
            sessionStorage.setItem('clearemi_preloaded', 'true');
          } catch {}
        }, 120);
      }
    };
    rafId = requestAnimationFrame(tick);

    // Hard 2.0s fail-safe unmount so preloader never blocks rendering
    const failSafe = setTimeout(() => {
      setVisible(false);
      try {
        sessionStorage.setItem('clearemi_preloaded', 'true');
      } catch {}
    }, 2000);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(failSafe);
    };
  }, []);

  const handleSkip = () => {
    setVisible(false);
    try {
      sessionStorage.setItem('clearemi_preloaded', 'true');
    } catch {}
  };

  const statusText =
    progress < 40
      ? 'LOADING RBI MATRIX'
      : progress < 88
      ? 'VERIFYING DETERMINISTIC RULES'
      : 'READY';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="clearemi-preloader"
          initial={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.35, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[100] flex flex-col justify-between bg-[#090D16] p-6 sm:p-10 text-slate-100 select-none overflow-hidden"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between font-mono-code text-[11px] uppercase tracking-[0.2em] text-slate-500">
            <span>CLEAREMI · ENGINE V2.4</span>
            <button
              type="button"
              onClick={handleSkip}
              className="text-slate-400 hover:text-[#38BDF8] transition-colors cursor-pointer"
            >
              Skip →
            </button>
          </div>

          {/* Center: Stage 1 (SVG Emblem Draw) + Stage 2 (Masked Staggered Wordmark & Hairline Rule) */}
          <div className="flex flex-col items-center justify-center my-auto">
            {/* Stage 1: Architectural Shield + Ledger Line SVG */}
            <svg
              width="52"
              height="52"
              viewBox="0 0 48 48"
              fill="none"
              className="mb-6"
              aria-hidden
            >
              <motion.path
                d="M24 4L8 10.5V22.5C8 33.2 14.8 41.9 24 44.5C33.2 41.9 40 33.2 40 22.5V10.5L24 4Z"
                stroke="#38BDF8"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0.3 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.path
                d="M16 20H32M16 26H27M16 32H23"
                stroke="#10B981"
                strokeWidth="1.75"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.35, delay: 0.12, ease: 'easeOut' }}
              />
            </svg>

            {/* Stage 2: Masked Staggered Typography */}
            <div className="flex items-center overflow-hidden">
              {LETTERS.map((char, idx) => (
                <div key={idx} className="overflow-hidden">
                  <motion.span
                    initial={{ y: '110%' }}
                    animate={{ y: '0%' }}
                    transition={{
                      duration: 0.45,
                      delay: 0.2 + idx * 0.03,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="font-display inline-block text-5xl sm:text-7xl font-extrabold uppercase tracking-[0.06em] text-white"
                  >
                    {char}
                  </motion.span>
                </div>
              ))}
            </div>

            {/* Expanding Precision Hairline Rule */}
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.55, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4 h-px w-56 sm:w-72 origin-center bg-gradient-to-r from-transparent via-[#38BDF8]/70 to-transparent"
            />
          </div>

          {/* Stage 3: Tabular Progress Counter + Status Ticks + 2px Bottom Progress Bar */}
          <div className="space-y-3">
            <div className="flex items-center justify-between font-mono-code text-[11px] uppercase tracking-[0.16em]">
              <span className="text-slate-400">{statusText}</span>
              <span className="tabular-nums text-white font-semibold">
                {String(progress).padStart(2, '0')}%
              </span>
            </div>
            <div className="h-[2px] w-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#38BDF8] to-[#10B981] transition-[width] duration-75"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
