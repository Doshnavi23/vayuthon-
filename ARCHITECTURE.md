# ARCHITECTURE — YUVA BHARATH

## 1. High-Level System Architecture

YUVA BHARATH uses a modular monorepo with strict separation between the client SPA (`apps/web`), the API & AI orchestration tier (`apps/api`), shared domain contracts (`packages/shared`), and the Supabase data/auth/storage plane (`supabase/`).

```text
+-----------------------------------------------------------------------------------+
|                                CLIENT TIER (apps/web)                             |
|  React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + React Router v7 + Recharts    |
|  - 7 Role-Protected Portal Shells (Student, Recruiter, Organizer, College,        |
|    Mentor, Government, Admin)                                                     |
|  - Smart Application Overlay (DraftBack IndexedDB, FormReady, PrivacySafe client) |
|  - Skill Verification Client (Consent Gate, MediaPipe Face/Presence, Tab Monitor) |
+-----------------------------------------+-----------------------------------------+
                                          | HTTPS + Supabase JWT (Bearer Token)
                                          v
+-----------------------------------------------------------------------------------+
|                            API & AI GATEWAY (apps/api)                            |
|  Node.js v24 + Express 5 + TypeScript + Zod + Helmet + CORS + Rate Limiting       |
|  1. Auth & RBAC Middleware (JWT Verification -> Role + Org Verification Gates)    |
|  2. Portal Domain Routers (/students, /applications, /verifications,              |
|     /opportunities, /recruiters, /organizers, /colleges, /mentors,                |
|     /government, /admin)                                                          |
|  3. AI & Intelligence Services (Server-Side Only):                                |
|     - Resume Parser & ATS Scorer (Gemini + Structured JSON Schema)                |
|     - Career Digital Twin Engine & Simulator                                      |
|     - Explainable Opportunity Matching Engine                                     |
|     - Fake Opportunity & Fraud Detector                                           |
|     - AI Viva & Assessment Question Generator                                     |
|     - Regional Course & Multilingual Syllabus Generator (Government Loop)           |
|  4. Privacy Firewall (K-Anonymity >= 10 Enforcement for Government Endpoints)     |
+--------------------+------------------------------------------+-------------------+
                     |                                          |
                     v                                          v
+-----------------------------------------+   +-------------------------------------+
|        SUPABASE DATA & AUTH PLANE       |   |      EXTERNAL AI & INTEGRATIONS     |
|  - Supabase Auth (Email, Google OAuth)  |   |  - Google Gemini API (@google/genai) |
|  - PostgreSQL + Row Level Security      |   |  - OCR Pipeline (Doc extraction)    |
|  - Materialized Regional Views (No PII) |   |  - Official LinkedIn OAuth (Phase 4)|
|  - Supabase Storage (Private Buckets,   |   |    [Labelled SIMULATED until keys]  |
|    Signed URLs for Resumes & Evidence)  |   +-------------------------------------+
+-----------------------------------------+
```

## 2. Core Innovation Closed-Loop Data Flow

The entire platform revolves around a 15-stage continuous feedback loop:

1. **Student Registration:** Supabase Auth issues identity; user selects `student` role and completes state/district/education profile.
2. **Resume Upload:** File stored in private Supabase Storage bucket (`resumes/`); signed URL accessed only by owner and backend parser.
3. **AI Career Digital Twin:** Backend parses resume + academic/project history into a structured `digital_twins` JSONB graph (verified vs. claimed skills, readiness index, domain affinities, trajectory vector).
4. **Skill Gap Analysis:** Compares Digital Twin against live regional/national industry skill demand (`opportunities` + `skill_taxonomy`).
5. **Personalized Learning:** Generates milestone-driven roadmaps linking free/verified courses, practice challenges, and mentor sessions.
6. **Evidence-Based Skill Verification:**
   - Consent-first camera monitoring (MediaPipe client landmark/presence check; zero raw video stored unless flagged and explicitly consented, or alternative supervised center path)
   - Tab-switch telemetry, randomized problem sets, practical coding evaluation, and AI-generated follow-up viva
   - Suspicious sessions escalate to `verification_reviews` (human reviewer queue)
   - Passing issues tamper-evident `skill_badges` with cryptographic QR verification hash
7. **Opportunity Matching:** Explainable scoring (skill overlap, verified badge weight, district/preference fit, eligibility rules) surfaces jobs, internships, hackathons, scholarships, and govt exams.
8. **Smart Application Module:**
   - *DraftBack:* Local encrypted/IndexedDB + server draft snapshots prevent form loss
   - *FormReady:* Pre-submission document completeness, format, size, and expiry check
   - *PrivacySafe:* Client + server regex/NER scan prevents accidental exposure of Aadhaar, PAN, bank details, or private keys in open text fields
   - *Document Conflict & Validity Check:* Cross-checks dates/names/CGPA across uploaded docs vs. profile
   - *Opportunity Loss Detector & Rejection Recovery:* Analyzes missed deadlines or rejections and routes student into targeted recovery sprints
   - *Fake Opportunity Detection:* Multi-signal scoring (domain mismatch, fee-demand scam heuristics, unverified recruiter flags)
9. **Career Outcome:** Tracks application milestones (shortlisted, interviewed, offered, placed, hackathon ranked).
10. **Aggregated Regional Skill Intelligence:** PostgreSQL scheduled/materialized aggregation strips all personal identifiers, groups by `(state_code, district_code, skill_id, qualification_band)`, and suppresses cells with `< 10` students.
11. **AI Course Generation:** Government officials inspect state/district gaps vs. local employer demand and trigger Gemini to synthesize structured regional training programs & syllabi.
12. **Regional Language Materials:** AI translates and localizes generated course modules into state languages with human/expert review workflow.
13. **Government Approval & Training Allocation:** Multi-step state/district approval workflow assigns accredited training centers and opens cohort enrollment.
14. **Training Delivery & Skill Improvement:** Enrolled students complete modules and take verified assessments.
15. **Updated Digital Twin:** Newly earned verified badges update the student's `digital_twins` readiness score, restarting the match loop.

## 3. Portal Architecture & Route Isolation

- **Frontend Routing (`apps/web/src/routes`):**
  - Public routes: `/`, `/ecosystem`, `/architecture`, `/verify/:badgeHash` (public QR verification), `/auth/login`, `/auth/register`
  - Protected portal shell: `/portal/<role>/*` wrapped in `<AuthGuard>` and `<RoleGuard allowedRoles={[...]} />`
  - Verification gate: Recruiter, Organizer, College, Mentor, and Government portals also enforce `<VerificationGate>` so unverified organizations see onboarding/verification status rather than privileged workflows.
- **Backend Route Isolation (`apps/api/src/routes/v1`):**
  - Every `/api/v1/<portal>/*` router mounts `authenticateUser` + `requireRole(...)` + `requireVerifiedAccount` (where applicable).
  - RLS in PostgreSQL provides defense-in-depth so even direct database queries via user JWT respect ownership and regional boundaries.

## 4. Security, Privacy & Compliance Architecture

- **Defense in Depth:**
  1. Client UI hides unauthorized navigation
  2. Express middleware verifies Supabase JWT signature, checks `profiles.role` and `profiles.account_status` in DB (never trusting client-supplied role headers)
  3. PostgreSQL RLS enforces row-level ownership
- **Government Privacy Firewall:**
  - Government service functions use dedicated read-only views (`v_regional_skill_gaps`, `v_regional_employment_outcomes`, `v_regional_demand_supply`) that contain **zero** `user_id`, `student_id`, `email`, `name`, or storage path columns.
  - Minimum cohort size (`HAVING COUNT(DISTINCT student_id) >= 10`) prevents singling out individuals in sparse districts.
- **File Security:**
  - Resumes, Aadhaar/ID docs (if ever validated transiently), and certificates are stored in private Supabase Storage buckets with MIME/size validation and short-lived signed URLs (`60s–300s`).
- **Auditability:**
  - All role grants, organization verifications, government program approvals, verification overrides, and moderation actions write immutable rows to `audit_logs`.

## 5. Folder Architecture

```text
vayuthon/
├── apps/
│   ├── api/
│   │   ├── src/
│   │   │   ├── config/          # Env validation (Zod), Supabase client factory
│   │   │   ├── middleware/      # Auth, RBAC, rate limit, error handler, audit logger
│   │   │   ├── modules/         # Domain modules (health, meta, future portals & AI)
│   │   │   ├── routes/          # Versioned /api/v1 router registry
│   │   │   ├── utils/           # Logger, API error classes, response envelope
│   │   │   ├── app.ts           # Express app setup
│   │   │   └── server.ts        # HTTP entrypoint
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── web/
│       ├── src/
│       │   ├── components/
│       │   │   ├── ui/          # Button, Card, Badge, EmptyState, StatusPill
│       │   │   └── layout/      # AppShell, Sidebar, TopBar, MobileDrawer
│       │   ├── context/         # ThemeContext (Light/Dark), AuthContext (scaffold)
│       │   ├── features/        # Shell overview, architecture explorer, portal stubs
│       │   ├── lib/             # API client, config, helpers
│       │   ├── routes/          # React Router v7 definitions & guards
│       │   ├── styles/          # Tailwind v4 tokens & semantic theme variables
│       │   ├── App.tsx
│       │   └── main.tsx
│       ├── index.html
│       ├── package.json
│       ├── tsconfig.json
│       └── vite.config.ts
├── packages/
│   └── shared/
│       ├── src/
│       │   ├── constants/       # Roles, portals, innovation loop stages, status enums
│       │   ├── rbac/            # 7-role permission matrix & helper predicates
│       │   ├── schemas/         # Zod validation schemas shared by FE & BE
│       │   ├── types/           # Core TypeScript domain & API envelope interfaces
│       │   └── index.ts
│       ├── package.json
│       └── tsconfig.json
└── supabase/
    └── migrations/
        ├── 0001_initial_schema.sql
        ├── 0002_domain_schema_expansion.sql
        ├── 0003_security_rls_and_grants.sql
        └── 0004_government_privacy_analytics.sql
```

## 6. Phase 2A Security Hardening Additions

- **API Rate Limiting:** `express-rate-limit` enforces `120 req/min` across `/api/v1` and `40 req/min` on metadata endpoints.
- **Public Health Sanitization:** `/api/v1/health` exposes only operational uptime/status (`{ service, status, version, uptimeSeconds }`); environment/key flags live strictly behind admin-authenticated `/api/v1/internal/diagnostics`.
- **Supabase Client Separation:** `apps/web/src/lib/supabase.ts` uses only the publishable key; `apps/api/src/lib/supabase.ts` separates user-scoped JWT clients (`createSupabaseUserClient`) from server-only `service_role` operations (`getSupabaseServiceClient`).
