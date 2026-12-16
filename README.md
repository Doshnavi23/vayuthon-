# YUVA BHARATH

**Tagline:** *From Student Potential to Real Opportunities*

YUVA BHARATH is an AI-powered student empowerment, career intelligence, verified talent discovery, and regional skill development ecosystem for India.

---

## Vision & Core Innovation

YUVA BHARATH connects seven interconnected stakeholder portals around a single closed-loop intelligence cycle:

```text
Student Registration
  -> Resume Upload
  -> AI Career Digital Twin
  -> Skill Gap Analysis
  -> Personalized Learning
  -> Evidence-Based Skill Verification
  -> Opportunity Matching
  -> Smart Application (DraftBack, FormReady, PrivacySafe)
  -> Career Outcome
  -> Aggregated Regional Skill Intelligence (Zero PII)
  -> AI Course Generation
  -> Government Approval
  -> Training Delivery
  -> Skill Improvement
  -> Updated Digital Twin
```

## Seven Interconnected Portals

1. **Student Portal** (`/portal/student`) — Resume parsing, ATS scoring, AI Career Digital Twin, career simulation, personalized learning roadmaps, portfolio & cover letter generation, Smart Application Engine, Skill Verification assessments, multilingual voice assistant, and Opportunity Ecosystem discovery.
2. **Recruiter / Business Portal** (`/portal/recruiter`) — Company verification, verified talent discovery, AI candidate matching, industry challenges, practical assessments, shortlisting, interviews, hiring feedback, and campus recruitment.
3. **Organizer Portal** (`/portal/organizer`) — Hackathons, ideathons, coding & business competitions, multi-round workflows, team & submission management, judging, leaderboards, and verifiable certificates.
4. **College Portal** (`/portal/college`) — Student & department rosters, placement readiness analytics, achievement tracking, institutional skill gap diagnostics, hackathon participation, and training coordination.
5. **Mentor Portal** (`/portal/mentor`) — Mentor verification, expertise profiles, AI mentor matching, session scheduling, guidance, assignments, project evaluation, and skill endorsement.
6. **Government Portal** (`/portal/government`) — Authorized state/district login, interactive India skill heatmap, aggregated regional skill-gap vs. industry-demand intelligence (strictly k-anonymous, zero student PII), AI regional training & syllabus generation in regional languages, approval workflows, center allocation, and outcome tracking.
7. **Admin Portal** (`/portal/admin`) — Role & organization verification, government account authorization, opportunity moderation, fraud & fake-opportunity triage, complaint resolution, audit logs, and platform security.

## Technology Stack (Verified Compatible)

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7, Lucide React, Recharts 3
- **Backend:** Node.js v24 + Express 5 + TypeScript + Zod + Helmet + CORS
- **Shared Contracts:** `@yuva-bharath/shared` workspace package (roles, permissions, Zod validation, API types)
- **Database, Auth & Storage:** Supabase PostgreSQL (RLS enforced), Supabase Auth (Email + Google OAuth), Supabase Storage (private signed-URL buckets)
- **AI & Verification (Phase 2+):** Google Gemini API (server-side), MediaPipe (consent-gated client presence check), OCR document extraction
- **Deployment Target:** GitHub + Vercel + Supabase

> **Why React + Vite + Express instead of Next.js?**  
> See [ARCHITECTURE.md](./ARCHITECTURE.md) and [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md). Windows 11 Application Control (`UsermodeCodeIntegrityPolicyEnforcementStatus = 2`) blocks `@next/swc-win32-x64-msvc`. Compatibility testing verified that Vite 8 (`esbuild.exe` + Rolldown), Tailwind CSS v4, TypeScript, `tsx`, and Express 5 execute cleanly without policy blocks.

## Monorepo Structure

```text
vayuthon/
├── apps/
│   ├── web/                 # React + TypeScript + Vite + Tailwind v4 SPA
│   └── api/                 # Express 5 + TypeScript REST API & AI gateway
├── packages/
│   └── shared/              # Shared TypeScript types, RBAC matrix, Zod schemas
├── supabase/
│   └── migrations/          # PostgreSQL DDL, RLS policies, aggregation views
├── .env.example             # Root environment template
└── *.md                     # Architecture, database, API, RBAC, UI, roadmap docs
```

## Quick Start (Phase 1 Shell)

> **Windows PowerShell Note:** Use `npm.cmd` instead of `npm` in Windows PowerShell to avoid `npm.ps1` / `spawn npm ENOENT` issues.

1. Copy environment templates:
   - `.env.example` -> `.env`
   - `apps/api/.env.example` -> `apps/api/.env`
   - `apps/web/.env.example` -> `apps/web/.env`
2. Install workspace dependencies:
   ```powershell
   npm.cmd install
   ```
3. Run development servers (API + Web concurrently):
   ```powershell
   npm.cmd run dev
   ```
   - Web App: `http://localhost:5173`
   - API Health: `http://localhost:4000/api/v1/health`
4. Run typecheck and production build:
   ```powershell
   npm.cmd run typecheck
   npm.cmd run build
   ```

## Documentation Index

- [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) — Environment findings, constraints, and decision log
- [ARCHITECTURE.md](./ARCHITECTURE.md) — System architecture, data flows, AI & privacy boundaries
- [ROLE_PERMISSIONS.md](./ROLE_PERMISSIONS.md) — 7-role RBAC matrix, verification gates, and RLS guarantees
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — Relational schema, ER model, indexes, and RLS design
- [API_DESIGN.md](./API_DESIGN.md) — RESTful API contract, auth headers, rate limits, error codes
- [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) — Visual tokens, typography, accessibility, light/dark themes
- [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md) — Phased implementation plan (Phases 1–8)
- [PROGRESS.md](./PROGRESS.md) — Live phase & milestone tracker
