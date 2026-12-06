'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, DoorOpen, HeartHandshake, ShieldCheck } from 'lucide-react';

const verified = '1 March 2026 (content/safety.yaml)';

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
};

export default function SafetyCard() {
  const [moneySent, setMoneySent] = useState(false);
  const quickExit = () => window.location.replace('/');

  return (
    <main
      id="main-content"
      className="relative min-h-screen overflow-x-clip bg-[#08111b] px-5 py-8 text-slate-100 sm:px-8 sm:py-12"
    >
      {/* Calm ambient background glows */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 left-1/4 h-[380px] w-[380px] rounded-full bg-teal-500/10 blur-[130px]" />
        <div className="absolute top-1/3 right-1/5 h-[340px] w-[340px] rounded-full bg-indigo-500/10 blur-[130px]" />
        <div className="absolute -bottom-20 left-1/2 h-[280px] w-[420px] -translate-x-1/2 rounded-full bg-rose-400/[0.08] blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <motion.div whileHover={{ x: -2 }} whileTap={{ scale: 0.98 }}>
            <Link
              href="/app/new"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-slate-300 underline-offset-4 transition-colors duration-150 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-teal-300"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              Back to situations
            </Link>
          </motion.div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={quickExit}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-slate-800/85 px-4 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:border-rose-300/40 hover:bg-slate-700/90 focus-visible:outline-2 focus-visible:outline-teal-300 cursor-pointer"
          >
            <DoorOpen size={16} className="text-rose-200" aria-hidden="true" />
            Quick exit
          </motion.button>
        </div>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/75 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-9"
        >
          {/* Teal -> Indigo -> Rose-gold top accent border */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-400 via-indigo-400 to-rose-300"
          />

          <div className="flex items-start gap-4 pt-1">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-teal-300/25 bg-teal-300/10 text-teal-200 shadow-inner">
              <ShieldCheck size={24} aria-hidden="true" />
            </span>
            <div>
              <p className="inline-flex items-center rounded-full border border-teal-300/25 bg-teal-300/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[.18em] text-teal-200">
                Safety card
              </p>
              <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                You deserve help. This is not your fault.
              </h1>
              <p className="mt-2.5 text-sm leading-6 text-slate-300">
                You do not have to handle this alone. Choose only the steps that feel safe for you.
              </p>
            </div>
          </div>

          <motion.ol
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 'some' }}
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: 0.06 } },
            }}
            className="mt-7 space-y-3.5"
          >
            {/* 1. Urgent warning: warm amber/coral accent */}
            <motion.li
              variants={itemVariants}
              whileHover={{ y: -2 }}
              className="rounded-2xl border border-amber-400/20 bg-slate-950/65 p-4 transition-[border-color,box-shadow] duration-200 hover:border-amber-300/45 hover:shadow-[0_8px_24px_rgba(251,191,36,0.06)]"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-white">1. Do not pay or reply</h2>
                <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-200">
                  Urgent
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-6 text-slate-300">
                Do not send money, passwords, PINs or one-time codes. You can stop responding and block the person if it is safe.
              </p>
            </motion.li>

            {/* 2. Evidence step: teal/emerald accent */}
            <motion.li
              variants={itemVariants}
              whileHover={{ y: -2 }}
              className="rounded-2xl border border-teal-400/20 bg-slate-950/65 p-4 transition-[border-color,box-shadow] duration-200 hover:border-teal-300/45 hover:shadow-[0_8px_24px_rgba(45,212,191,0.06)]"
            >
              <h2 className="font-semibold text-white">2. Keep evidence if safe</h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-300">
                Keep messages, usernames, phone numbers, payment references and dates. Do not forward or post private or intimate images.
              </p>
            </motion.li>

            {/* 3. Official reporting: crisp teal/emerald accent */}
            <motion.li
              variants={itemVariants}
              whileHover={{ y: -2 }}
              className="rounded-2xl border border-teal-400/20 bg-slate-950/65 p-4 transition-[border-color,box-shadow] duration-200 hover:border-teal-300/45 hover:shadow-[0_8px_24px_rgba(45,212,191,0.06)]"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-white">3. Get support and report</h2>
                <span className="rounded-full border border-teal-400/25 bg-teal-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-teal-200">
                  Official Help
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-6 text-slate-300">
                Tell a trusted adult or someone you trust. In India, report cybercrime at{' '}
                <a
                  className="font-medium text-teal-200 underline underline-offset-4 hover:text-teal-100 focus-visible:outline-2 focus-visible:outline-teal-300"
                  href="https://cybercrime.gov.in"
                  target="_blank"
                  rel="noreferrer"
                >
                  cybercrime.gov.in
                </a>{' '}
                or call{' '}
                <a
                  className="font-medium text-teal-200 underline underline-offset-4 hover:text-teal-100 focus-visible:outline-2 focus-visible:outline-teal-300"
                  href="tel:1930"
                >
                  1930
                </a>
                . For immediate physical danger, call{' '}
                <a
                  className="font-medium text-teal-200 underline underline-offset-4 hover:text-teal-100 focus-visible:outline-2 focus-visible:outline-teal-300"
                  href="tel:112"
                >
                  112
                </a>
                .
              </p>
              <a
                className="mt-3 inline-flex items-center gap-2 rounded-lg border border-teal-400/25 bg-teal-400/10 px-3 py-1.5 text-sm font-medium text-teal-200 transition-colors duration-150 hover:border-teal-300/50 hover:bg-teal-400/15 hover:text-teal-100 focus-visible:outline-2 focus-visible:outline-teal-300"
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noreferrer"
              >
                Open official cybercrime portal
                <ArrowRight size={14} aria-hidden="true" />
              </a>
            </motion.li>

            {/* 4. Urgent intimate image warning: warm amber/coral accent */}
            <motion.li
              variants={itemVariants}
              whileHover={{ y: -2 }}
              className="rounded-2xl border border-rose-400/20 bg-slate-950/65 p-4 transition-[border-color,box-shadow] duration-200 hover:border-rose-300/45 hover:shadow-[0_8px_24px_rgba(251,113,133,0.06)]"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-white">4. If someone is threatening to share an intimate image</h2>
                <span className="rounded-full border border-rose-400/25 bg-rose-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-rose-200">
                  Protected Tools
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-6 text-slate-300">
                You are not to blame. These tools make a digital fingerprint on your device; do not download or send an image to ClearEMI or to anyone. Read each tool’s instructions carefully.
              </p>
              <div className="mt-3 flex flex-wrap gap-3 text-sm">
                <a
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-teal-200 underline underline-offset-4 transition-colors duration-150 hover:border-teal-300/40 hover:text-teal-100 focus-visible:outline-2 focus-visible:outline-teal-300"
                  href="https://takeitdown.ncmec.org"
                  target="_blank"
                  rel="noreferrer"
                >
                  Take It Down (if it was made before you turned 18)
                </a>
                <a
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-teal-200 underline underline-offset-4 transition-colors duration-150 hover:border-teal-300/40 hover:text-teal-100 focus-visible:outline-2 focus-visible:outline-teal-300"
                  href="https://stopncii.org"
                  target="_blank"
                  rel="noreferrer"
                >
                  StopNCII (if you were 18 or older)
                </a>
              </div>
            </motion.li>

            {/* 5. If money was sent: crisp teal/emerald accent */}
            <motion.li
              variants={itemVariants}
              whileHover={{ y: -2 }}
              className="rounded-2xl border border-teal-400/20 bg-slate-950/65 p-4 transition-[border-color,box-shadow] duration-200 hover:border-teal-300/45 hover:shadow-[0_8px_24px_rgba(45,212,191,0.06)]"
            >
              <h2 className="font-semibold text-white">5. If money was sent</h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-300">
                Contact your bank using its official app or the number on your card as soon as you can. You can also report it through 1930.
              </p>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setMoneySent(true)}
                className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-300 px-4 text-sm font-semibold text-slate-950 shadow-sm transition-colors duration-150 hover:bg-teal-200 focus-visible:outline-2 focus-visible:outline-teal-300 cursor-pointer"
              >
                I sent money
                <ArrowRight size={15} aria-hidden="true" />
              </motion.button>
              <AnimatePresence>
                {moneySent && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.2 }}
                    className="mt-3 rounded-xl border border-teal-300/25 bg-teal-300/[.08] p-3.5"
                  >
                    <p className="text-sm text-teal-50">
                      The fraud check can help you decide what to review next. It does not contact your bank.
                    </p>
                    <Link
                      href="/app/fraud"
                      className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-teal-200 underline underline-offset-4 hover:text-teal-100 focus-visible:outline-2 focus-visible:outline-teal-300"
                    >
                      Open the fraud flow
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.li>

            {/* Talk with a trusted adult: calm indigo/violet accent */}
            <motion.li
              variants={itemVariants}
              whileHover={{ y: -2 }}
              className="rounded-2xl border border-indigo-400/25 bg-indigo-950/25 p-4 transition-[border-color,box-shadow] duration-200 hover:border-indigo-300/50 hover:shadow-[0_8px_24px_rgba(129,140,248,0.08)]"
            >
              <h2 className="flex items-center gap-2 font-semibold text-white">
                <span className="grid size-7 place-items-center rounded-lg border border-indigo-400/30 bg-indigo-400/15 text-indigo-200">
                  <HeartHandshake size={16} aria-hidden="true" />
                </span>
                Talk with a trusted adult
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-300">
                A family member, teacher, counselor or another adult you trust can stay with you while you decide what to do. If you are under 18 in India, Child Helpline is{' '}
                <a
                  className="font-medium text-indigo-200 underline underline-offset-4 hover:text-indigo-100 focus-visible:outline-2 focus-visible:outline-indigo-300"
                  href="tel:1098"
                >
                  1098
                </a>
                .
              </p>
            </motion.li>
          </motion.ol>

          <p className="mt-6 border-t border-white/10 pt-4 text-xs leading-5 text-slate-400">
            No files are uploaded here, and this card does not send email or contact anyone. Resource details last verified: {verified}. Quick exit returns to the ClearEMI home page and replaces this page in browser history.
          </p>
        </motion.section>
      </div>
    </main>
  );
}
