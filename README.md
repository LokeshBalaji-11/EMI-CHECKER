# ClearEMI

**A voice-first co-pilot that finds who is charging you, proves whether a charge is wrongful, and files the complaint for you without a branch visit.**

![Next.js](https://img.shields.io/badge/Next.js-frontend-black?logo=next.js)
![FastAPI](https://img.shields.io/badge/FastAPI-backend-009688?logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![Languages](https://img.shields.io/badge/Languages-EN%20%7C%20%E0%B0%A4%E0%B1%86%E0%B0%B2%E0%B1%81%E0%B0%97%E0%B1%81%20%7C%20%E0%A4%B9%E0%A4%BF%E0%A4%82%E0%A4%A6%E0%A5%80-blue)
![Status](https://img.shields.io/badge/Status-hackathon%20build-orange)

> Built for **INNOVATE INDIA Hackathon 2026**.

**Live demo:** `<add link>` &nbsp;|&nbsp; **Demo video:** `<add link>`

> **Try it in 2 minutes:** open the app and switch on **Judge Mode**. It needs no login, no microphone and no API keys.

---

## The problem

Many borrowers are charged bounce fees, penal charges and GST by lenders they have never visited, such as NBFCs and digital lenders. The money leaves through an auto-debit (NACH), so the charge shows up on the statement of their own bank. Two parties can charge at once: the customer's bank (a return fee) and the lender (bounce or penal charges). It is hard to tell which charge is wrongful, who to complain to, and how to do it without visiting a branch. This hits older people and first-time borrowers hardest.

ClearEMI answers three questions:

1. **Who is taking money from my account?**
2. **Was the charge wrongful, and what is the evidence?**
3. **What do I do next, and to whom?**

## What it does

| Area | What you get |
|---|---|
| **EMI bounce check** | Upload a statement (PDF, CSV or pasted SMS). Six deterministic checks give a verdict (Legitimate, Wrongful, Excess charge, Suspicious, Needs review) with the exact statement lines as proof and an evidence-strength score. |
| **Closed-loan audit** | Upload the full history of a finished loan. Every bounce and penal charge is checked: reason codes, GST on penal charges, repeated presentations, date-dependent rules and time-bar flags. |
| **Who is charging me?** | Detects recurring debits and the entity behind each. Shows who charged what (your bank's return fee versus the lender's charge) and the complaint target for each. |
| **Complaint and escalation** | Drafts the complaint with a refund calculation, finds the lender's official grievance path, composes the email, and tracks the lender, then Ombudsman timeline. |
| **Account blocked or closed** | Wizard for payment apps and wallets: finds the regulated entity behind the app, shows its grievance ladder with sources, and drafts the email. |
| **Fraud checks** | "Check before I pay" for messages, links and screenshots, plus bank-specific fraud-reporting steps and the liability rules that apply to the transaction date. |
| **Voice and language** | English, Telugu and Hindi. Voice input with read-back of amounts and dates, and a family or helper mode. |
| **Safety card** | A calm, no-shame guide for threats and blackmail, with quick exit and official helplines. |

## How it works

```mermaid
flowchart LR
    U[User: voice, text, photo, statement] --> F[Next.js app]
    F -->|stateless API calls| B[FastAPI backend]
    F --- L[(Browser storage: tickets and history)]
    B --> P[Parsers: PDF, CSV, SMS, OCR]
    B --> R[Rules engine: deterministic verdicts and money]
    B --> C[Verified content: lenders, banks, apps, rules]
    B -.optional.-> M[LLM: parsing fallback and wording]
    B -.optional.-> S[Speech provider]
    F --> E[Email: Gmail draft or send, WhatsApp share]
```

**Design principles**

- **Math and verdicts are deterministic.** An LLM never calculates an amount or decides a verdict. It only parses messy text and polishes drafts, and templates take over if it fails.
- **Nothing is sent without confirmation.** Amounts, dates and account suffixes are shown in large digits and read back. Sending stays disabled until the user confirms each one.
- **Every contact and rule has a source.** Entries in `content/` carry an official source link and a last-verified date. Third-party aggregator sites are not used as sources.
- **Honest wording.** The app says "red flags found" or "no red flags found, still confirm", never "safe". Compensation is described as "up to", never promised.
- **Privacy by design.** The server processes requests in memory. Tickets and history live in the browser. Personal numbers are masked before any model call, and audio is not stored.

<!-- Keep the privacy line above only after the server-side storage removal and the no-storage test have passed. -->

## Regulatory basis

ClearEMI encodes the following. Rules change, so confirm the dates and references against the official sources before relying on them.

| Topic | What the app uses |
|---|---|
| RBI Integrated Ombudsman Scheme 2026 (from 1 July 2026) | Complain to the lender first. Wait 30 days (longer for some categories), then file with the Ombudsman within 90 days. Helpline 14448. |
| Customer protection in unauthorised electronic transactions | Existing rules apply to transactions before 1 Jan 2027. New directions (RBI/2026-27/167) apply to transactions on or after that date. |
| GST on penal charges | CBIC Circular 245/02/2025 (28 Jan 2025): no GST is payable on penal charges for breach of loan terms. |
| Penal charges in loan accounts | RBI Responsible Business Conduct Directions, 2025 (NBFC reference RBI/DOR/2025-26/362). |

## Tech stack

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS, browser storage (IndexedDB)
- **Backend:** Python 3.12, FastAPI, Pydantic, pdfplumber, OCR, pytest
- **Optional services:** Gemini or Groq (drafting), Sarvam (Indian-language speech), Gmail (sending)

## Repository layout

```
.
├── backend/              FastAPI service
│   └── app/
│       ├── api/v1/       HTTP routes
│       ├── services/     extraction, audit, fraud, grievance, voice, output
│       ├── rules/        deterministic rules engine
│       ├── content/      lenders, banks, apps, rules, escalation (with sources)
│       └── models/       Pydantic models
├── ClearEMI/
│   └── frontend/         Next.js app (landing, workspace, wizards, demo)
├── content/              shared content files
├── fixtures/narrations/  masked sample bank-statement narrations
└── scripts/              maintenance scripts
```

## Getting started

**Prerequisites:** Python 3.12, Node.js (recent LTS), Git.

```bash
git clone https://github.com/LokeshBalaji-11/EMI-CHECKER.git
cd EMI-CHECKER
```

### Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate    macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # Windows: Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

Check `http://localhost:8000/health`. API docs are at `http://localhost:8000/docs`.

### Frontend

```bash
cd ClearEMI/frontend
npm install
```

Create `.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_GOOGLE_CLIENT_ID=<optional>
```

```bash
npm run dev
```

Open `http://localhost:3000`. Set the backend's allowed CORS origin to `http://localhost:3000`.

### Configuration

Everything works without keys in Judge Mode. Keys switch on the live features.

| Setting | Required? | Without it |
|---|---|---|
| LLM key (Gemini or Groq) | Optional | Deterministic logic is unaffected. Drafts and explanations fall back to templates. |
| Speech key (Sarvam) | Optional | No live voice. Typing and Judge Mode samples still work. |
| Google client ID | Optional | Users get a prefilled Gmail or mailto draft instead of one-click send. |
| Search provider key | Optional, off by default | Contacts come from the curated directory. |

The exact variable names are in `backend/.env.example`. Never commit `.env` files.

## API overview

| Endpoint | Purpose |
|---|---|
| `POST /v1/extract/statement`, `/v1/extract/sms` | Parse statements and SMS alerts |
| `POST /v1/verify` | Deterministic EMI verification with a trace |
| `POST /v1/evidence/score` | Evidence-strength score |
| `POST /v1/audit/closed-loan` | Closed-loan charge audit |
| `POST /v1/fraud/message`, `/v1/fraud/payment-proof` | Fraud and phishing checks |
| `POST /v1/fraud/timeline`, `GET /v1/fraud/playbook` | Liability timeline by date, bank fraud steps |
| `GET /v1/apps/search`, `POST /v1/blocks/plan` | Account-blocked and app grievance planning |
| `POST /v1/contact/resolve`, `GET /v1/escalation` | Grievance contacts and Ombudsman rules |
| `POST /v1/complaint/draft`, `/v1/email/compose`, `/v1/evidence/pack` | Complaint, email and PDF brief |
| `POST /v1/voice/transcribe`, `/v1/voice/speak`, `/v1/voice/turn` | Voice gateway and dialogue |

Full details are in the interactive docs at `/docs`.

## Testing

```bash
# Backend
cd backend && pytest -q

# Frontend
cd ClearEMI/frontend && npm run build
npx playwright install && npx playwright test
```

## Project status

| Area | Status |
|---|---|
| Statement parsing, rules engine, evidence score, complaint brief | Working |
| Closed-loan audit and document generators | Working |
| Account-blocked wizard and app directory | Working |
| Fraud checks and bank fraud playbooks | Working |
| Voice gateway (EN, TE, HI) | Built, needs a speech key for live use |
| Gmail one-click send | Draft and mailto fallback working, sign-in in progress |
| WhatsApp handoff and backup and restore | In progress |
| End-to-end browser tests | Planned |

## Limitations

- ClearEMI is a support tool. It is **not legal or financial advice**, and it does not guarantee any refund or outcome.
- Many bounce charges are legitimate. The app reports those as legitimate.
- Contact details and rules change. Every entry shows its source and last-verified date, and users should confirm numbers on the institution's own website.
- Lenders are not integrated. Complaints go by the user's own email, with a prefilled draft as fallback.
- Demo data is synthetic. Never test against real bank or lender inboxes.

## Roadmap

- Account Aggregator integration for consented statement retrieval
- Lender-side integrations and pilots with grievance teams
- More verified bank, lender and app entries
- Push-free reminders (calendar files) extended to every escalation step

## Team

`<Team name>` — `<names and roles>`

## License

`<Choose a license, for example MIT, and add a LICENSE file>`
