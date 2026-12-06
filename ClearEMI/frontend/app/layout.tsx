import type { Metadata } from "next";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n";
import Preloader from "@/components/Preloader";
import SmoothScroll from "@/components/SmoothScroll";

export const metadata: Metadata = {
  metadataBase: new URL("https://clearemi.com"),
  title: {
    default: "ClearEMI — AI Consumer Defense & Grievance Shield",
    template: "%s | ClearEMI",
  },
  description:
    "Automate bank statement audits, detect fraudulent bounce fees and phishing traps, calculate exact GST refunds, and draft formal RBI-compliant grievances.",
  keywords: [
    "EMI refund",
    "bank bounce charge dispute",
    "wrongful debit audit",
    "RBI ombudsman complaint draft",
    "consumer financial defense AI",
  ],
  authors: [{ name: "ClearEMI Team" }],
  creator: "ClearEMI",
  publisher: "ClearEMI",
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#0B162C] text-slate-100 font-sans">
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <I18nProvider>
          <Preloader />
          <SmoothScroll>{children}</SmoothScroll>
        </I18nProvider>
      </body>
    </html>
  );
}
