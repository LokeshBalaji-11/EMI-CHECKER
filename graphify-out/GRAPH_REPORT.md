# Graph Report - EMI  (2026-12-03)

## Corpus Check
- 104 files · ~47,176 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 3, .ico 1, .css 1)

## Summary
- 687 nodes · 1613 edges · 41 communities (31 shown, 10 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 60 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- v1/router.py
- db.ts
- main.py
- lucide-react
- gooey-delete-confirm.tsx
- pixel-swarm-dropdown.tsx
- tickets/service.py
- universal_router.py
- components.json
- compilerOptions
- create_ticket
- holo-flip-badge.tsx
- package.json
- tickets/router.py
- test_masking.py
- ascii-rain.tsx
- services
- resizable-navbar.tsx
- clickeffects.tsx
- loaders.tsx
- react
- test_prevent_misuse.py
- dependencies
- react
- case_router.py
- Backend
- Base
- logging.py
- scripts
- frontend/README.md
- v1/router.py
- test_tickets.py
- AGENTS.md
- backend
- file-drop.tsx

## God Nodes (most connected - your core abstractions)
1. `Statement` - 33 edges
2. `AppError` - 30 edges
3. `SourceRef` - 27 edges
4. `react` - 21 edges
5. `Base` - 19 edges
6. `TicketService` - 19 edges
7. `GooeyDeleteConfirm()` - 19 edges
8. `PixelSwarmDropdown()` - 18 edges
9. `VerifyRequest` - 16 edges
10. `TicketModel` - 16 edges

## Surprising Connections (you probably didn't know these)
- `PaymentProofRequest` --uses--> `Statement`  [INFERRED]
  backend/app/models/fraud.py → backend/app/models/domain.py
- `post_ticket_reply()` --uses--> `ExtractionService`  [INFERRED]
  backend/app/tickets/router.py → backend/app/services/extraction.py
- `post_ticket_reply()` --uses--> `NotificationService`  [INFERRED]
  backend/app/tickets/router.py → backend/app/services/notification.py
- `TicketStateMachine` --uses--> `AppError`  [INFERRED]
  backend/app/tickets/engine.py → backend/app/core/errors.py
- `TicketService` --uses--> `AppError`  [INFERRED]
  backend/app/tickets/service.py → backend/app/core/errors.py

## Import Cycles
- None detected.

## Communities (41 total, 10 thin omitted)

### Community 0 - "v1/router.py"
Cohesion: 0.09
Nodes (39): demo_scenarios(), email_compose(), evidence_pack(), extract_statement(), reminders_ics(), score_evidence(), verify_transaction(), LoanDetails (+31 more)

### Community 1 - "db.ts"
Cohesion: 0.11
Nodes (29): CaseVerdictContent(), load(), CaseVerdictPage(), NewAuditPage(), load(), api, API_BASE_URL, apiClient() (+21 more)

### Community 2 - "main.py"
Cohesion: 0.11
Nodes (6): app_error_handler(), AppError, http_exception_handler(), unhandled_exception_handler(), RequestSizeLimitMiddleware, rate_limit_exceeded_handler()

### Community 3 - "lucide-react"
Cohesion: 0.14
Nodes (5): nextConfig, lucide-react@^1.86.0, next@16.4.6, lucide-react, next

### Community 4 - "gooey-delete-confirm.tsx"
Cohesion: 0.14
Nodes (29): ADVANCED_DEFAULTS, clamp(), closeState(), cssOf(), cycleParts(), DEFAULT_FONT, demoSample(), drawLabel() (+21 more)

### Community 5 - "pixel-swarm-dropdown.tsx"
Cohesion: 0.12
Nodes (27): ADVANCED_DEFAULTS, AUTOPLAY_LOOP_DEFAULTS, byte(), Cell, clamp01(), CLOSE_EASE, demoOrder(), fontStack() (+19 more)

### Community 6 - "tickets/service.py"
Cohesion: 0.20
Nodes (9): TicketSLAService, TicketStateMachine, get_ticket_guidance(), TicketActionModel, TicketActionState, TicketEventModel, TicketModel, TicketStatus (+1 more)

### Community 7 - "universal_router.py"
Cohesion: 0.08
Nodes (16): GrievanceService, SafetyResource, SafetyService, ShieldAnalyzeRequest, GuidanceEngine, CaseClassifyRequest, CaseClassifyResponse, classify_case() (+8 more)

### Community 8 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 9 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 10 - "create_ticket"
Cohesion: 0.15
Nodes (10): create_ticket(), delete_ticket(), EventPostRequest, get_ticket(), post_event(), TicketCreateRequest, TicketCreateResponse, TicketReplyRequest (+2 more)

### Community 11 - "holo-flip-badge.tsx"
Cohesion: 0.18
Nodes (16): ADVANCED_DEFAULTS, AuroraArt(), BACK_DEFAULTS, DEFAULT_FONT, DEFAULT_STATS, Emblem(), GROUP_FALLBACKS, HoloFlipBadge() (+8 more)

### Community 12 - "package.json"
Cohesion: 0.12
Nodes (21): eslintConfig, devDependencies, eslint@^9, eslint-config-next@16.4.6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/node@^20, @types/react@^19 (+13 more)

### Community 14 - "tickets/router.py"
Cohesion: 0.20
Nodes (3): Settings, get_db(), NotificationService

### Community 15 - "test_masking.py"
Cohesion: 0.28
Nodes (12): mask_aadhaar(), mask_account_number(), mask_email(), mask_pan(), mask_phone(), mask_upi(), test_mask_aadhaar(), test_mask_account_number() (+4 more)

### Community 17 - "ascii-rain.tsx"
Cohesion: 0.23
Nodes (12): Column, DEFAULTS, DigitalRain(), DigitalRainProps, __OriginkitBase_DigitalRain(), draw(), layout(), loop() (+4 more)

### Community 18 - "services"
Cohesion: 0.17
Nodes (11): key, value, services, buildCommand, env, envVars, name, plan (+3 more)

### Community 19 - "resizable-navbar.tsx"
Cohesion: 0.18
Nodes (10): geistMono, geistSans, metadata, RootLayout(), I18nContext, I18nContextType, I18nProvider(), Language (+2 more)

### Community 21 - "clickeffects.tsx"
Cohesion: 0.29
Nodes (7): Effect, InteractionMode, MouseEffects(), __OriginkitBase_MouseEffects(), __originkitPresetProps, Particle, Props

### Community 22 - "loaders.tsx"
Cohesion: 0.31
Nodes (9): BarsLoader(), box, DotsLoader(), LoaderProps, LoaderSize, OrbitLoader(), PulseLoader(), Shell() (+1 more)

### Community 23 - "react"
Cohesion: 0.15
Nodes (12): LandingPage(), Pin3DProps, RINGS, GlowingEffect(), GlowingEffectProps, HyperText(), HyperTextProps, MovingBorderProps (+4 more)

### Community 24 - "test_prevent_misuse.py"
Cohesion: 0.12
Nodes (4): EmailCapTracker, setup_db(), setup_db(), setup_db()

### Community 25 - "dependencies"
Cohesion: 0.12
Nodes (18): Button(), buttonVariants, dependencies, @base-ui/react@^1.9.0, class-variance-authority@^0.7.1, cn@^0.5.2, gsap@^3.15.1, react@19.3.0 (+10 more)

### Community 26 - "react"
Cohesion: 0.14
Nodes (8): MenuContext, ScrollVelocityProps, TimelineItem, TimelineProps, VanishInputProps, motion@^14.14.0, motion, react

### Community 27 - "case_router.py"
Cohesion: 0.18
Nodes (6): CaseRespondRequest, CaseResponse, CaseTokenRequest, create_case_link_token(), get_case(), respond_case()

### Community 28 - "Backend"
Cohesion: 0.33
Nodes (5): Architecture, Backend, Commands, Conventions, Docker

### Community 29 - "Base"
Cohesion: 0.20
Nodes (9): CaseService, LenderCaseTokenModel, Base, EvidenceFileModel, setup_db(), test_public_case_access_and_responses(), setup_db(), test_report_abuse_and_case_notice() (+1 more)

### Community 31 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, start

### Community 32 - "frontend/README.md"
Cohesion: 0.50
Nodes (3): Deploy on Vercel, Getting Started, Learn More

### Community 33 - "v1/router.py"
Cohesion: 0.11
Nodes (33): AbuseReportRequest, classify_reply(), ContactResolveRequest, draft_complaint(), explain_statement(), extract_sms(), fraud_message(), fraud_payment_proof() (+25 more)

### Community 38 - "file-drop.tsx"
Cohesion: 0.67
Nodes (3): FileDrop(), FileDropProps, formatSize()

## Knowledge Gaps
- **1 isolated node(s):** `backend`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 214 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `db.ts`, `lucide-react`, `gooey-delete-confirm.tsx`, `pixel-swarm-dropdown.tsx`, `file-drop.tsx`, `holo-flip-badge.tsx`, `package.json`, `ascii-rain.tsx`, `resizable-navbar.tsx`, `clickeffects.tsx`, `react`, `dependencies`?**
  _High betweenness centrality (0.101) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `Statement` (e.g. with `PaymentProofRequest` and `EvidenceScoreRequest`) actually correct?**
  _`Statement` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `backend` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `v1/router.py` be split into smaller, more focused modules?**
  _Cohesion score 0.08864864864864865 - nodes in this community are weakly interconnected._
- **Why does `AppError` connect `main.py` to `v1/router.py`, `v1/router.py`, `tickets/service.py`, `create_ticket`, `tickets/router.py`, `test_prevent_misuse.py`, `case_router.py`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `AppError` (e.g. with `RequestSizeLimitMiddleware` and `TicketStateMachine`) actually correct?**
  _`AppError` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `db.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1140819964349376 - nodes in this community are weakly interconnected._