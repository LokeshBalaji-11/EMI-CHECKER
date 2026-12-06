'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  FileSpreadsheet,
  Landmark,
  Mail,
  RefreshCw,
  Scale,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { LanguageSwitcher } from '@/components/language-switcher';
import {
  CopyButton,
  LoadingSpinner,
  ScrollProgressBar,
  SkeletonBlock,
  StickyErrorBanner,
  ThemeToggle,
} from '@/components/ux-polish';

const techStack = [
  { cat: 'FRONTEND', name: 'Next.js 16 & React' },
  { cat: 'LANGUAGE', name: 'TypeScript' },
  { cat: 'STYLING', name: 'Tailwind CSS' },
  { cat: 'MOTION', name: 'Framer Motion & Lenis' },
  { cat: 'BACKEND', name: 'FastAPI & Python' },
  { cat: 'DATABASE', name: 'SQLite & In-Memory Vault' },
  { cat: 'PARSING', name: 'PDF / CSV / SMS Extractor' },
  { cat: 'COMPLIANCE', name: 'RBI Grievance Rule Engine' },
  { cat: 'AI DRAFTS', name: 'Ombudsman & NOC Generator' },
  { cat: 'TESTING', name: 'Playwright E2E Audit' },
];

const features8 = [
  {
    num: '01',
    title: 'Statement Audit',
    desc: 'Parse PDF and CSV bank statements locally to extract EMI debits, dates, and running balances.',
    points: ['Local PDF & CSV parsing', 'Running balance timeline', 'Zero inbox access'],
    accent: 'border-t-[#0D9488] hover:border-[#14B8A6]',
    badge: 'bg-[#0D9488]/15 text-[#0F766E] border-[#0D9488]/35',
    dot: 'text-[#0D9488]',
  },
  {
    num: '02',
    title: 'Hidden Fee Detection',
    desc: 'Flag wrongful bounce charges, duplicate debits, and fees exceeding agreed sanction caps.',
    points: ['Bounce-despite-balance check', 'Duplicate ECS/NACH flags', 'Sanction cap verification'],
    accent: 'border-t-[#E11D48] hover:border-[#F43F5E]',
    badge: 'bg-[#E11D48]/12 text-[#BE123C] border-[#E11D48]/30',
    dot: 'text-[#E11D48]',
  },
  {
    num: '03',
    title: 'Refundable Calculator',
    desc: 'Compute exact recoverable principal plus 18% GST with deterministic rule-based precision.',
    points: ['Principal + 18% GST math', 'Per-incident fee breakdown', 'Deterministic rule audit'],
    accent: 'border-t-[#10B981] hover:border-[#059669]',
    badge: 'bg-[#10B981]/15 text-[#047857] border-[#10B981]/35',
    dot: 'text-[#059669]',
  },
  {
    num: '04',
    title: 'Evidence Pack PDF',
    desc: 'Export a structured, court- and ombudsman-ready PDF summary with transaction citations.',
    points: ['Timestamped proof table', 'RBI Master Direction refs', 'One-click PDF export'],
    accent: 'border-t-[#6366F1] hover:border-[#4F46E5]',
    badge: 'bg-[#6366F1]/15 text-[#4338CA] border-[#6366F1]/35',
    dot: 'text-[#4F46E5]',
  },
  {
    num: '05',
    title: 'Closed Loan Audit',
    desc: 'Verify post-closure interest accruals, delayed NOCs, and stale active CIBIL reporting.',
    points: ['Post-closure debit scan', 'NOC delay tracker', 'CIBIL status check'],
    accent: 'border-t-[#F59E0B] hover:border-[#D97706]',
    badge: 'bg-[#F59E0B]/15 text-[#B45309] border-[#F59E0B]/35',
    dot: 'text-[#D97706]',
  },
  {
    num: '06',
    title: 'Request Documents Generator',
    desc: 'Draft formal requests for missing loan closure certificates, statements, and sanction letters.',
    points: ['Closure & NOC templates', 'Sanction letter requests', 'Ready-to-send format'],
    accent: 'border-t-[#06B6D4] hover:border-[#0891B2]',
    badge: 'bg-[#06B6D4]/15 text-[#0E7490] border-[#06B6D4]/35',
    dot: 'text-[#0891B2]',
  },
  {
    num: '07',
    title: 'Authorisation Letter Generator',
    desc: 'Create signed family/representative authorisation letters for GRO escalations.',
    points: ['Representative GRO format', 'Parent/family loan support', 'Printable & editable'],
    accent: 'border-t-[#8B5CF6] hover:border-[#7C3AED]',
    badge: 'bg-[#8B5CF6]/15 text-[#6D28D9] border-[#8B5CF6]/35',
    dot: 'text-[#7C3AED]',
  },
  {
    num: '08',
    title: 'Complaint & RBI Escalation',
    desc: 'Generate RBI Master Direction-cited grievance drafts and escalate from Branch GRO to Ombudsman.',
    points: ['4-level RBI matrix', '30-day Ombudsman rule', 'Editable grievance drafts'],
    accent: 'border-t-[#BE123C] hover:border-[#E11D48]',
    badge: 'bg-[#BE123C]/12 text-[#9F1239] border-[#BE123C]/30',
    dot: 'text-[#BE123C]',
  },
];

const faqs = [
  {
    q: 'Does ClearEMI store my bank statements or read my Gmail inbox?',
    a: 'No. Statement parsing and evidence scoring run statelessly in-memory without inbox access. You review and approve every draft before downloading or sending.',
    cat: 'privacy',
  },
  {
    q: 'Which bank statement formats and lenders are supported?',
    a: 'ClearEMI supports PDF and CSV bank statements as well as pasted SMS alerts across major Indian banks and NBFCs including HDFC, ICICI, SBI, Axis, Kotak, and Bajaj Finance.',
    cat: 'audit',
  },
  {
    q: 'How does the 30-day RBI Ombudsman escalation rule work?',
    a: 'You complain to your lender first (Customer Care → GRO → PNO). If there is no reply within 30 days or the reply is unsatisfactory, ClearEMI prepares your RBI CMS Ombudsman pack.',
    cat: 'escalation',
  },
  {
    q: 'Can ClearEMI help if my loan is closed but the NOC is delayed?',
    a: 'Yes. Stage 02 (Closed Loan Audit) detects un-updated CIBIL status and post-closure interest, and generates formal Document Requests and GRO Authorisation Letters.',
    cat: 'noc',
  },
  {
    q: 'Are the generated complaint letters legally and formally valid?',
    a: 'Drafts follow RBI Master Directions and Fair Practices Code formatting with exact transaction timestamps, balance proofs, and refundable GST breakdowns.',
    cat: 'escalation',
  },
  {
    q: 'How does the Fraud & Phishing Shield check recovery messages?',
    a: 'It inspects sender IDs against curated lender directories, flags shortened or lookalike URLs, detects credential/OTP harvesting, and runs local OCR on screenshots.',
    cat: 'privacy',
  },
  {
    q: 'Is ClearEMI available in Telugu and Hindi?',
    a: 'Yes. Use the language switcher in the navbar or dashboard sidebar at any time to switch instantly between English, తెలుగు (Telugu), and हिन्दी (Hindi).',
    cat: 'audit',
  },
  {
    q: 'How fast can I prepare an evidence pack?',
    a: 'Under 60 seconds. Upload your statement or load a demo case, verify the flagged entries, and download your Evidence Pack PDF immediately.',
    cat: 'audit',
  },
];

export default function LandingPage() {
  const { t } = useI18n();
  const [getStartedOpen, setGetStartedOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [contactOpen, setContactOpen] = useState(false);
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactLoading, setContactLoading] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [stickyError, setStickyError] = useState<string | null>(null);
  const [telemetryLoading, setTelemetryLoading] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [showTopBtn, setShowTopBtn] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [faqFilter, setFaqFilter] = useState<'all' | 'privacy' | 'audit' | 'escalation' | 'noc'>('all');
  const [istTime, setIstTime] = useState('--:--:--');

  useEffect(() => {
    document.documentElement.removeAttribute('data-dashboard-theme');
    let saved: string | null = null;
    try {
      saved = localStorage.getItem('clearemi_theme');
    } catch {}
    const initial = saved === 'light' ? 'light' : 'dark';
    document.documentElement.classList.toggle('light', initial === 'light');
    document.documentElement.classList.toggle('dark', initial === 'dark');
    if (initial !== 'dark') {
      const id = requestAnimationFrame(() => setTheme(initial));
      return () => cancelAnimationFrame(id);
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.classList.toggle('light', next === 'light');
    document.documentElement.classList.toggle('dark', next === 'dark');
    try {
      localStorage.setItem('clearemi_theme', next);
    } catch {}
  };

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === '/' && !isTyping && !searchOpen && !contactOpen && !getStartedOpen) {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setContactOpen(false);
        setGetStartedOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, contactOpen, getStartedOpen]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchedFeatures = features8.filter(
      (f) => !q || f.title.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q) || f.num.includes(q)
    );
    const matchedFaqs = faqs.filter(
      (f) => !q || f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q) || f.cat.toLowerCase().includes(q)
    );
    return { matchedFeatures, matchedFaqs };
  }, [searchQuery]);

  const handleRefreshTelemetry = () => {
    setTelemetryLoading(true);
    setTimeout(() => setTelemetryLoading(false), 650);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactEmail.trim() || !contactEmail.includes('@') || !contactMsg.trim()) {
      setStickyError('Please enter a valid email address and message before sending.');
      return;
    }
    setStickyError(null);
    setContactLoading(true);
    setTimeout(() => {
      setContactLoading(false);
      setContactSent(true);
      setContactEmail('');
      setContactMsg('');
    }, 700);
  };

  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(new Date());
        setIstTime(formatted);
      } catch {
        setIstTime('12:00:00');
      }
    };
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, []);

  const filteredFaqs = faqFilter === 'all' ? faqs : faqs.filter((f) => f.cat === faqFilter);

  const stages = [
    {
      num: '01',
      tag: t('stage01Tag'),
      title: t('stage01Title'),
      desc: t('stage01Desc'),
      href: '/app/new',
      cta: t('navNewAudit'),
      bullets: ['PDF, CSV & SMS Extraction', 'Wrongful Bounce & Excess Fee Flags', 'Exact Principal + 18% GST Refund'],
      accent: 'border-[#06B6D4]/40 hover:border-[#06B6D4]',
      tagColor: 'text-[#06B6D4]',
    },
    {
      num: '02',
      tag: t('stage02Tag'),
      title: t('stage02Title'),
      desc: t('stage02Desc'),
      href: '/app/closed-loan',
      cta: t('navClosedLoan'),
      bullets: ['Missing NOC & Closure Detection', 'Request Documents & Auth Letter', 'GRO & CIBIL Status Enforcement'],
      accent: 'border-[#6366F1]/40 hover:border-[#6366F1]',
      tagColor: 'text-[#6366F1]',
    },
    {
      num: '03',
      tag: t('stage03Tag'),
      title: t('stage03Title'),
      desc: t('stage03Desc'),
      href: '/app/fraud',
      cta: t('navFraudShield'),
      bullets: ['Loan App & Phishing Link Scanner', 'Tamper-Evident PDF Evidence Pack', 'Customer Care → GRO → PNO → Ombudsman'],
      accent: 'border-[#F43F5E]/40 hover:border-[#F43F5E]',
      tagColor: 'text-[#FB7185]',
    },
  ];

  const isLight = theme === 'light';

  return (
    <main
      id="main-content"
      className={`min-h-screen overflow-x-clip selection:bg-[#06B6D4] selection:text-[#0B162C] transition-colors duration-200 ${
        isLight ? 'bg-slate-50 text-slate-900' : 'bg-[#0B162C] text-slate-100'
      }`}
    >
      <ScrollProgressBar />

      {/* 1. Sticky Glass Navbar */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-xl transition-colors duration-200 ${
          isLight
            ? 'border-slate-200 bg-white/90 text-slate-900'
            : 'border-white/10 bg-[#0B162C]/90 text-slate-100'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 whitespace-nowrap">
            <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-[#06B6D4] to-[#10B981] text-[#0B162C] shadow-md shadow-[#06B6D4]/25">
              <Landmark size={17} strokeWidth={2.4} />
            </span>
            <span className="font-display text-xl font-bold uppercase tracking-wide">
              Clear<span className="text-[#06B6D4]">EMI</span>
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className={`hidden xl:flex items-center gap-4 font-mono-code text-[11px] tracking-[0.1em] ${
              isLight ? 'text-slate-700' : 'text-slate-300'
            }`}
          >
            <Link href="/app" className="whitespace-nowrap hover:text-[#06B6D4] transition-colors">
              {t('nav01Dashboard')}
            </Link>
            <a href="#stages" className="whitespace-nowrap hover:text-[#06B6D4] transition-colors">
              {t('nav02Stages')}
            </a>
            <a href="#technologies" className="whitespace-nowrap hover:text-[#E11D48] transition-colors">
              {t('nav03Technologies')}
            </a>
            <a href="#faq" className="whitespace-nowrap hover:text-[#06B6D4] transition-colors">
              {t('nav04Faq')}
            </a>
            <Link href="/safety" className="whitespace-nowrap hover:text-[#14B8A6] transition-colors uppercase">
              05 {t('navSafety', 'Safety')}
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search features and FAQs (Ctrl+K or /)"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-[background-color,border-color,color] duration-150 cursor-pointer ${
                isLight
                  ? 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
                  : 'border-white/15 bg-[#0F1D38] text-slate-200 hover:border-[#06B6D4]/50 hover:text-white'
              }`}
            >
              <Search size={13} aria-hidden="true" />
              <span className="hidden md:inline">Search</span>
              <kbd
                className={`hidden sm:inline-block rounded px-1.5 py-0.5 font-mono-code text-[10px] ${
                  isLight ? 'bg-white text-slate-600 border border-slate-300' : 'bg-[#0B162C] text-slate-400 border border-white/10'
                }`}
              >
                ⌘K
              </kbd>
            </button>

            <ThemeToggle theme={theme} onToggle={toggleTheme} />

            <LanguageSwitcher isLight={isLight} />

            <button
              type="button"
              onClick={() => {
                setContactSent(false);
                setContactOpen(true);
              }}
              className={`hidden md:inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-[background-color,border-color,color] duration-150 cursor-pointer ${
                isLight
                  ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                  : 'border-white/15 bg-[#0F1D38] text-slate-200 hover:border-[#06B6D4]/50 hover:text-white'
              }`}
            >
              <Mail size={13} aria-hidden="true" />
              <span>Contact</span>
            </button>

            <button
              type="button"
              onClick={() => setGetStartedOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0D9488] to-[#14B8A6] px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_0_24px_rgba(13,148,136,0.35)] whitespace-nowrap transition-[filter] duration-150 hover:brightness-110 cursor-pointer"
            >
              {t('letsGetStarted')} <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <StickyErrorBanner message={stickyError} onDismiss={() => setStickyError(null)} />

      {/* Hero Section (Deep Navy #0B162C / Light Slate) */}
      <section
        className={`relative overflow-hidden border-b px-5 pb-20 pt-14 sm:px-8 sm:pt-20 lg:pb-28 ${
          isLight ? 'border-slate-200 bg-[#0B162C] text-slate-100' : 'border-white/10 bg-[#0B162C] text-slate-100'
        }`}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -top-28 left-1/5 h-[460px] w-[460px] rounded-full bg-emerald-500/15 blur-[130px]" />
          <div className="absolute top-12 right-1/6 h-[420px] w-[420px] rounded-full bg-teal-400/12 blur-[130px]" />
          <div className="absolute -bottom-24 left-1/2 h-[340px] w-[520px] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#F43F5E]/15 via-[#6366F1]/15 to-emerald-500/10 blur-[125px]" />
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 lg:gap-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="min-w-0"
          >
            <p className="font-mono-code text-xs uppercase tracking-[0.2em] text-[#06B6D4]">
              {t('heroEyebrow')}
            </p>
            <h1 className="font-display mt-5 text-[clamp(2.2rem,4.3vw,4.35rem)] font-extrabold uppercase leading-[1.15] tracking-[-0.015em] text-white break-words">
              {t('heroHeadlineLine1')} <br />
              <span className="text-[#FB7185]">{t('heroHeadlineLine2')}</span>{' '}
              <span className="gradient-text-cyan-emerald">{t('heroHeadlineLine3')}</span>
            </h1>
            <p className="font-serif-editorial mt-6 max-w-2xl text-[clamp(1.2rem,2.1vw,1.65rem)] leading-[1.38] text-slate-200">
              {t('heroLeadSerif')}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Link
                  href="/app"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-to-r from-[#0D9488] to-[#14B8A6] px-6 text-sm font-bold text-white shadow-[0_12px_36px_rgba(13,148,136,0.35)] whitespace-nowrap transition-[filter] duration-150 hover:brightness-110"
                >
                  {t('openDashboard')} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </motion.div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setGetStartedOpen(true)}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/10 bg-[#E11D48]/15 px-6 text-sm font-semibold text-rose-100 backdrop-blur-md whitespace-nowrap transition-colors duration-150 hover:border-[#F43F5E]/50 hover:bg-[#E11D48]/25 cursor-pointer"
              >
                {t('letsGetStarted')} <Sparkles size={15} className="text-[#F43F5E]" aria-hidden="true" />
              </motion.button>
            </div>
          </motion.div>

          {/* Interactive Live Dashboard Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            whileHover={{ y: -4 }}
            transition={{ duration: 0.55, delay: 0.12 }}
            className="animate-float glass-navy rounded-3xl border border-white/10 backdrop-blur-md p-6 min-w-0"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-[#06B6D4]">
                  [ LIVE PREVIEW · RB-IOS 2026 ]
                </p>
                <h2 className="mt-1 text-lg font-bold text-white">Audit Telemetry Snapshot</h2>
              </div>
              <div className="flex items-center gap-2">
                <CopyButton
                  value="ClearEMI Audit Snapshot · Refundable + GST: ₹5,590 · Evidence Score: 92/100 · RB-IOS 2026 Level 1-4"
                  label="Copy"
                  onCopyError={(msg) => setStickyError(msg)}
                />
                <button
                  type="button"
                  onClick={handleRefreshTelemetry}
                  aria-label="Refresh telemetry preview"
                  className="rounded-full border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:border-[#06B6D4]/50 hover:text-white transition-colors cursor-pointer"
                >
                  <RefreshCw size={13} className={telemetryLoading ? 'animate-spin text-[#06B6D4]' : ''} aria-hidden="true" />
                </button>
                <span className="rounded-full border border-[#10B981]/35 bg-[#10B981]/15 px-2.5 py-1 font-mono-code text-[10px] font-semibold text-[#10B981]">
                  READY
                </span>
              </div>
            </div>

            {telemetryLoading ? (
              <div className="mt-4 space-y-3" aria-busy="true" aria-label="Refreshing telemetry snapshot">
                <div className="grid grid-cols-2 gap-3">
                  <SkeletonBlock className="h-20 w-full rounded-2xl" />
                  <SkeletonBlock className="h-20 w-full rounded-2xl" />
                </div>
                <SkeletonBlock className="h-10 w-full rounded-xl" />
                <SkeletonBlock className="h-10 w-full rounded-xl" />
                <SkeletonBlock className="h-10 w-full rounded-xl" />
              </div>
            ) : (
              <>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/10 bg-[#0B162C]/80 p-4">
                    <p className="font-mono-code text-[10px] uppercase text-slate-400">Refundable + GST</p>
                    <p className="font-mono-code mt-1 text-2xl font-bold text-[#10B981]">₹5,590</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#0B162C]/80 p-4">
                    <p className="font-mono-code text-[10px] uppercase text-slate-400">Evidence Score</p>
                    <p className="font-mono-code mt-1 text-2xl font-bold text-[#06B6D4]">92 / 100</p>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  {[
                    { label: '05 Sep · EMI Debit Successful', amt: '₹5,000', tag: 'VERIFIED', cls: 'text-[#10B981] bg-[#10B981]/15 border-[#10B981]/30' },
                    { label: '05 Sep · Wrongful Bounce Fee', amt: '₹590', tag: 'WRONGFUL', cls: 'text-rose-200 bg-[#F43F5E]/20 border-[#F43F5E]/40' },
                    { label: 'RBI Escalation Readiness', amt: 'Level 1–4', tag: 'MAPPED', cls: 'text-indigo-200 bg-[#6366F1]/20 border-[#6366F1]/35' },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B162C]/60 px-3.5 py-2.5 text-xs">
                      <span className="text-slate-200 truncate pr-2">{row.label}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono-code font-semibold text-white">{row.amt}</span>
                        <span className={`rounded-full border px-2 py-0.5 font-mono-code text-[9px] font-bold ${row.cls}`}>
                          {row.tag}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </motion.div>
        </div>
      </section>

      {/* 2. Stage 01-03 Feature Description Cards + 12-Feature Numbered Grid (Warm Ivory #F7F5F0) */}
      <section id="stages" className="ivory-surface border-b border-slate-300 px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
          >
            <p className="font-mono-code text-xs font-semibold uppercase tracking-[0.2em] text-[#FB7185]">
              {t('stagesEyebrow')}
            </p>
            <h2 className="font-display mt-3 text-4xl font-extrabold uppercase text-[#0B162C] sm:text-5xl">
              {t('stagesHeading')}
            </h2>
          </motion.div>

          {/* 3 Editorial Stage Cards */}
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {stages.map((stage, idx) => (
              <motion.article
                key={stage.num}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.1 }}
                className={`flex flex-col justify-between rounded-3xl border bg-white p-7 shadow-sm transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 ${stage.accent}`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className={`font-mono-code text-xs font-bold tracking-wider ${stage.tagColor}`}>
                      {stage.tag}
                    </span>
                    <span className="font-display text-3xl font-extrabold text-slate-300">{stage.num}</span>
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-[#0B162C]">{stage.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{stage.desc}</p>
                  <ul className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-xs font-medium text-slate-700">
                    {stage.bullets.map((b) => (
                      <li key={b} className="flex items-center gap-2">
                        <span className="font-mono-code font-bold text-[#FB7185]">+</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-2 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    href={stage.href}
                    className="inline-flex items-center gap-2 rounded-full bg-[#0D9488] px-5 py-2.5 text-xs font-bold text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#0F766E]"
                  >
                    {stage.cta} <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  {stage.num === '03' && (
                    <Link href="/app/case/case_1" className="font-mono-code text-xs font-semibold text-[#E11D48] whitespace-nowrap hover:underline">
                      Sample Case →
                    </Link>
                  )}
                </div>
              </motion.article>
            ))}
          </div>

          {/* 8-Feature Numbered Grid (01 to 08) */}
          <div id="features" className="mt-20">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono-code text-xs font-semibold uppercase tracking-[0.2em] text-[#BE123C]">
                  {t('featuresEyebrow')}
                </p>
                <h2 className="font-display mt-3 text-4xl font-extrabold uppercase text-[#0B162C] sm:text-5xl">
                  {t('featuresHeading')}
                </h2>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#BE123C]/30 bg-[#BE123C]/10 px-3.5 py-1.5 font-mono-code text-xs font-bold text-[#BE123C]">
                01 — 08 · 8 FEATURES
              </span>
            </div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 'some' }}
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.045 } },
              }}
              className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
            >
              {features8.map((feat) => (
                <motion.div
                  key={feat.num}
                  variants={{
                    hidden: { opacity: 0, y: 14 },
                    visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
                  }}
                  whileHover={{ y: -3 }}
                  className={`flex flex-col justify-between rounded-2xl border border-slate-200 border-t-4 bg-white p-6 shadow-sm transition-[border-color,box-shadow] duration-150 hover:shadow-md ${feat.accent}`}
                >
                  <div>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono-code text-xs font-bold ${feat.badge}`}
                    >
                      {feat.num}
                    </span>
                    <h3 className="mt-3.5 text-lg font-bold text-[#0B162C]">{feat.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
                  </div>
                  <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3.5 text-xs font-medium text-slate-700">
                    {feat.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <span className={`font-mono-code font-bold leading-4 ${feat.dot}`} aria-hidden="true">
                          +
                        </span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. Moving Horizontal Technologies Marquee ([ TECHNOLOGIES ]) */}
      <section id="technologies" className="relative bg-[#0B162C] py-16 border-b border-[#E11D48]/30 overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -top-20 left-1/3 h-64 w-96 rounded-full bg-[#E11D48]/10 blur-[110px]" />
        </div>
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8 mb-7 flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono-code inline-flex items-center gap-2 rounded-full border border-[#E11D48]/40 bg-[#E11D48]/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#FDA4AF]">
            <span className="size-1.5 rounded-full bg-[#F43F5E]" aria-hidden="true" />
            {t('techEyebrow')}
          </p>
          <span className="font-mono-code text-[11px] uppercase tracking-[0.16em] text-rose-300/80">
            10-LAYER DETERMINISTIC STACK
          </span>
        </div>
        <div className="marquee-wrapper relative flex overflow-hidden">
          <div className="animate-marquee flex gap-6 pr-6 will-change-transform">
            {[...techStack, ...techStack].map((item, idx) => (
              <div
                key={`${item.name}-${idx}`}
                className="shrink-0 rounded-2xl border border-[#E11D48]/30 bg-[#0F1D38]/90 px-6 py-4 min-w-[240px] transition-[border-color,background-color] duration-200 hover:border-[#F43F5E] hover:bg-[#1A1228]"
              >
                <span className="inline-block rounded-full border border-[#E11D48]/35 bg-[#E11D48]/15 px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-[0.18em] text-[#FDA4AF]">
                  {item.cat}
                </span>
                <p className="mt-2 text-base font-bold text-white whitespace-nowrap">{item.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Question & Answer ([ QUESTIONS ] FAQ Section) */}
      <section id="faq" className="ivory-surface px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-300 pb-8">
            <div>
              <p className="font-mono-code text-xs font-semibold uppercase tracking-[0.2em] text-[#BE123C]">
                {t('faqEyebrow')}
              </p>
              <h2 className="font-display mt-3 text-4xl font-extrabold uppercase text-[#0B162C] sm:text-5xl">
                {t('faqHeading')}
              </h2>
            </div>

            <div className="flex flex-wrap gap-2 font-mono-code text-[11px] uppercase">
              {(['all', 'audit', 'privacy', 'escalation', 'noc'] as const).map((cat) => {
                const isActive = faqFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFaqFilter(cat)}
                    className={`relative rounded-full px-3.5 py-1.5 font-semibold transition-colors duration-150 cursor-pointer ${
                      isActive
                        ? 'text-white'
                        : 'border border-slate-300 bg-white text-slate-700 hover:border-slate-500'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="faq-filter-pill"
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-full bg-[#0B162C]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-slate-300">
            {filteredFaqs.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q} className="grid gap-4 py-6 lg:grid-cols-[1fr_1.15fr] lg:items-start">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="font-serif-editorial text-left text-2xl text-[#0B162C] hover:text-[#BE123C] transition-colors cursor-pointer"
                  >
                    {item.q}
                  </button>
                  <div className="text-sm leading-relaxed text-slate-700">
                    {item.a}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Monumental Footer */}
      <footer className="bg-[#0B162C] px-5 pt-20 pb-8 text-slate-200 sm:px-8 border-t border-white/10 overflow-hidden">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <p className="font-serif-editorial text-4xl leading-[1.1] text-white sm:text-6xl">
                {t('footerStatementStart')}{' '}
                <span className="italic text-[#FB7185]">{t('footerStatementCoral')}</span>
              </p>
            </div>

            <nav aria-label="Footer navigation" className="divide-y divide-white/10 border-y border-white/10">
              {[
                ['01 DASHBOARD', '/app'],
                ['02 NEW AUDIT', '/app/new'],
                ['03 CLOSED LOAN', '/app/closed-loan'],
                ['04 FRAUD SHIELD', '/app/fraud'],
                ['05 HISTORY', '/app/history'],
                ['06 SAFETY', '/safety'],
              ].map(([label, href]) => (
                <Link
                  key={href}
                  href={href}
                  className="group flex items-center justify-between py-3.5 font-mono-code text-sm font-semibold tracking-wider text-slate-200 hover:text-[#06B6D4] transition-colors"
                >
                  <span>{label}</span>
                  <ArrowUpRight size={17} className="text-[#F43F5E] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              ))}
            </nav>
          </div>

          <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 font-mono-code text-xs text-slate-400">
            <span>LIVE IST · {istTime}</span>
            <span>CLEAREMI · CONSUMER DEFENSE</span>
          </div>

          <div aria-hidden className="mt-6 select-none overflow-hidden text-center">
            <span className="font-display block text-[17vw] font-extrabold uppercase leading-[0.8] tracking-[-0.04em] bg-gradient-to-r from-[#F43F5E] via-[#06B6D4] to-[#6366F1] bg-clip-text text-transparent opacity-90">
              CLEAREMI
            </span>
          </div>
        </div>
      </footer>

      {/* Back-to-Top Button */}
      <AnimatePresence>
        {showTopBtn && (
          <motion.button
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            type="button"
            aria-label="Back to top"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="fixed bottom-6 right-6 z-50 grid size-11 place-items-center rounded-full border border-[#06B6D4]/40 bg-[#0B162C]/90 text-[#06B6D4] shadow-xl backdrop-blur-md transition-[background-color,color,transform] duration-150 hover:bg-[#06B6D4] hover:text-[#0B162C] cursor-pointer"
          >
            <ArrowUp size={18} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* "Let's Get Started" Modal */}
      <AnimatePresence>
        {getStartedOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setGetStartedOpen(false)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 14 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl rounded-3xl border border-[#06B6D4]/30 bg-[#0B162C] p-6 sm:p-8 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[#06B6D4]">
                    [ CLEAREMI GUIDED TRIAGE ]
                  </p>
                  <h2 className="font-display mt-1 text-3xl font-extrabold uppercase text-white">
                    {t('letsGetStarted')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setGetStartedOpen(false)}
                  aria-label="Close"
                  className="rounded-xl border border-white/10 p-2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="mt-5 space-y-3">
                {[
                  { href: '/app/new', title: t('path1Title'), desc: t('path1Desc'), icon: FileSpreadsheet, accent: 'text-[#06B6D4] border-[#06B6D4]/30' },
                  { href: '/app/closed-loan', title: t('path2Title'), desc: t('path2Desc'), icon: Scale, accent: 'text-indigo-300 border-[#6366F1]/30' },
                  { href: '/app/fraud', title: t('path3Title'), desc: t('path3Desc'), icon: ShieldAlert, accent: 'text-[#FB7185] border-[#F43F5E]/30' },
                ].map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <Link
                      key={opt.href}
                      href={opt.href}
                      onClick={() => setGetStartedOpen(false)}
                      className={`flex items-start gap-4 rounded-2xl border bg-[#0F1D38]/80 p-4 transition hover:bg-[#132240] ${opt.accent}`}
                    >
                      <Icon className="mt-0.5 h-6 w-6 shrink-0" />
                      <div className="flex-1">
                        <h3 className="font-bold text-white">{opt.title}</h3>
                        <p className="mt-1 text-xs text-slate-300">{opt.desc}</p>
                      </div>
                      <ArrowRight size={16} className="mt-1 shrink-0 text-slate-400" />
                    </Link>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
              {/* Site Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSearchOpen(false)}
            className="fixed inset-0 z-[90] flex items-start justify-center bg-black/75 p-4 pt-14 sm:pt-20 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Site search"
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl overflow-hidden rounded-3xl border border-white/15 bg-slate-950/85 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-md"
            >
              <div className="p-4 border-b border-white/10">
                <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-slate-950/85 px-4 py-2.5 transition-[border-color,box-shadow] duration-150 focus-within:border-emerald-400/60 focus-within:ring-2 focus-within:ring-emerald-500/20">
                  <Search size={18} className="text-emerald-400 shrink-0" aria-hidden="true" />
                  <input
                    type="search"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search 8 features, RBI escalation, NOC, or FAQs..."
                    aria-label="Search features and FAQs"
                    className="w-full bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
                  />
                  <span className="hidden sm:inline-flex shrink-0 items-center rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono-code text-[10px] font-semibold text-emerald-300 whitespace-nowrap">
                    {searchResults.matchedFeatures.length} Features · {searchResults.matchedFaqs.length} FAQs
                  </span>
                  <motion.button
                    type="button"
                    whileHover={{ rotate: 90, scale: 1.08 }}
                    whileTap={{ scale: 0.94 }}
                    transition={{ duration: 0.18 }}
                    onClick={() => setSearchOpen(false)}
                    aria-label="Close search"
                    className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-emerald-400/40 hover:text-white cursor-pointer"
                  >
                    <X size={16} aria-hidden="true" />
                  </motion.button>
                </div>
              </div>

              <div className="max-h-[68vh] overflow-y-auto p-5 space-y-5">
                <div>
                  <p className="font-mono-code text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-400">
                    Features ({searchResults.matchedFeatures.length})
                  </p>
                  {searchResults.matchedFeatures.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-400">No matching features found.</p>
                  ) : (
                    <motion.div
                      key={searchQuery}
                      initial="hidden"
                      animate="visible"
                      variants={{
                        hidden: {},
                        visible: { transition: { staggerChildren: 0.03 } },
                      }}
                      className="mt-2.5 grid gap-2.5 sm:grid-cols-2"
                    >
                      {searchResults.matchedFeatures.map((feat) => (
                        <motion.a
                          key={feat.num}
                          href="#features"
                          variants={{
                            hidden: { opacity: 0, y: 8 },
                            visible: { opacity: 1, y: 0, transition: { duration: 0.2 } },
                          }}
                          whileHover={{ y: -2 }}
                          onClick={() => setSearchOpen(false)}
                          className="rounded-xl border border-white/10 bg-[#0F1D38]/85 p-3.5 transition-[border-color,box-shadow] duration-150 hover:border-emerald-400/50 hover:shadow-[0_8px_24px_rgba(16,185,129,0.1)]"
                        >
                          <span className="font-mono-code text-[11px] font-bold text-emerald-400">{feat.num}</span>
                          <p className="mt-0.5 text-sm font-semibold text-white">{feat.title}</p>
                          <p className="mt-1 text-xs text-slate-300 line-clamp-2">{feat.desc}</p>
                        </motion.a>
                      ))}
                    </motion.div>
                  )}
                </div>

                <div>
                  <p className="font-mono-code text-[11px] font-bold uppercase tracking-[0.18em] text-[#FB7185]">
                    FAQs ({searchResults.matchedFaqs.length})
                  </p>
                  {searchResults.matchedFaqs.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-400">No matching questions found.</p>
                  ) : (
                    <div className="mt-2 space-y-2">
                      {searchResults.matchedFaqs.map((faq) => {
                        const originalIdx = faqs.findIndex((f) => f.q === faq.q);
                        return (
                          <a
                            key={faq.q}
                            href="#faq"
                            onClick={() => {
                              setFaqFilter('all');
                              if (originalIdx >= 0) setOpenFaqIdx(originalIdx);
                              setSearchOpen(false);
                            }}
                            className="block rounded-xl border border-white/10 bg-[#0F1D38]/80 p-3 hover:border-[#FB7185]/50 transition-colors"
                          >
                            <p className="text-sm font-semibold text-white">{faq.q}</p>
                            <p className="mt-1 text-xs text-slate-400 line-clamp-2">{faq.a}</p>
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Contact / Support Modal */}
      <AnimatePresence>
        {contactOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setContactOpen(false)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Contact ClearEMI Support"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl border border-[#06B6D4]/30 bg-[#0B162C] p-6 sm:p-8 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[#06B6D4]">
                    [ SUPPORT &amp; GRIEVANCE DESK ]
                  </p>
                  <h2 className="font-display mt-1 text-3xl font-extrabold uppercase text-white">
                    Contact ClearEMI
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setContactOpen(false)}
                  aria-label="Close contact dialog"
                  className="rounded-xl border border-white/10 p-2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0F1D38]/80 px-4 py-3 text-xs">
                <div>
                  <p className="font-mono-code text-[10px] uppercase text-slate-400">Direct Support Email</p>
                  <p className="mt-0.5 font-mono-code font-semibold text-white">support@clearemi.in</p>
                </div>
                <CopyButton
                  value="support@clearemi.in"
                  label="Copy Email"
                  onCopyError={(msg) => setStickyError(msg)}
                />
              </div>

              {contactSent ? (
                <div className="mt-5 rounded-2xl border border-[#10B981]/40 bg-[#10B981]/10 p-5 text-center">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-[#10B981]" aria-hidden="true" />
                  <h3 className="mt-2 text-base font-bold text-white">Message Queued</h3>
                  <p className="mt-1 text-xs text-slate-300">
                    Thank you. Our consumer defense desk will respond with guidance shortly.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="mt-5 space-y-4">
                  <div>
                    <label htmlFor="contact-email" className="block font-mono-code text-[11px] uppercase tracking-wider text-slate-300">
                      Your Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0F1D38] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#06B6D4] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-message" className="block font-mono-code text-[11px] uppercase tracking-wider text-slate-300">
                      How can we help?
                    </label>
                    <textarea
                      id="contact-message"
                      rows={3}
                      value={contactMsg}
                      onChange={(e) => setContactMsg(e.target.value)}
                      placeholder="Describe your EMI bounce charge, delayed NOC, or statement issue..."
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0F1D38] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#06B6D4] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={contactLoading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0D9488] to-[#14B8A6] px-5 py-2.5 text-sm font-bold text-white transition-[filter] duration-150 hover:brightness-110 disabled:opacity-60 cursor-pointer"
                  >
                    {contactLoading ? (
                      <LoadingSpinner label="Sending message..." />
                    ) : (
                      <>
                        <span>Send Message</span>
                        <Send size={14} aria-hidden="true" />
                      </>
                    )}
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
