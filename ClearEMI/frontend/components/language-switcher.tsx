'use client';

import { motion } from 'framer-motion';
import { useI18n, type Language } from '@/lib/i18n';

const LANGUAGES: Array<{ code: Language; short: string; native: string; label: string }> = [
  { code: 'en', short: 'EN', native: 'EN', label: 'English' },
  { code: 'te', short: 'TE', native: 'తెలుగు', label: 'Telugu' },
  { code: 'hi', short: 'HI', native: 'हिन्दी', label: 'Hindi' },
];

interface LanguageSwitcherProps {
  isLight?: boolean;
  compact?: boolean;
  layoutId?: string;
  accent?: 'emerald' | 'crimson';
}

/**
 * Accessible segmented language switcher with Framer Motion layoutId active pill.
 */
export function LanguageSwitcher({
  isLight = false,
  compact = false,
  layoutId = 'lang-switcher-pill',
  accent = 'emerald',
}: LanguageSwitcherProps) {
  const { lang, setLang } = useI18n();
  const isCrimson = accent === 'crimson';

  return (
    <div
      role="group"
      aria-label="Display language"
      className={`inline-flex items-center rounded-full border backdrop-blur-md transition-colors duration-300 ${
        compact ? 'w-full justify-between p-1 text-[11px]' : 'p-0.5 text-xs'
      } ${
        isLight
          ? 'border-slate-300 bg-slate-100/90 text-slate-700'
          : isCrimson
            ? 'border-rose-400/25 bg-slate-900/80 text-slate-300 shadow-[0_0_20px_rgba(244,63,94,0.08)]'
            : 'border-white/15 bg-slate-900/80 text-slate-300 shadow-[0_0_20px_rgba(16,185,129,0.08)]'
      }`}
    >
      {LANGUAGES.map((item) => {
        const active = lang === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLang(item.code)}
            aria-pressed={active}
            aria-label={`Switch language to ${item.label}`}
            className={`relative inline-flex items-center justify-center gap-1 rounded-full font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
              compact ? 'flex-1 px-2 py-1.5' : 'px-2.5 py-1'
            } ${
              active
                ? isCrimson
                  ? 'text-white font-semibold'
                  : 'text-slate-950 font-bold'
                : isLight
                  ? 'text-slate-700 hover:text-slate-950'
                  : 'text-slate-300 hover:text-white'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className={`absolute inset-0 rounded-full shadow-sm ${
                  isCrimson
                    ? 'bg-gradient-to-r from-[#E11D48] to-[#F43F5E]'
                    : 'bg-gradient-to-r from-[#10B981] to-[#14B8A6]'
                }`}
                aria-hidden="true"
              />
            )}
            {item.code !== 'en' && !compact && (
              <span
                className={`relative z-10 font-mono-code text-[10px] uppercase tracking-wider ${
                  active
                    ? isCrimson
                      ? 'text-rose-100'
                      : 'text-slate-950/80'
                    : 'text-slate-400'
                }`}
              >
                {item.short}
              </span>
            )}
            <span className="relative z-10">{item.native}</span>
          </button>
        );
      })}
    </div>
  );
}
