# PROJECT_CONTEXT — YUVA BHARATH

**Last Updated:** 2026-12-16  
**Current Phase:** Phase 1 — Architecture, Compatibility Verification & Scalable Foundation Shell

---

## 1. Product Identity

- **Name:** YUVA BHARATH
- **Tagline:** *From Student Potential to Real Opportunities*
- **Mission:** Empower students across India with an AI Career Digital Twin, anti-failure Smart Applications, evidence-based skill verification, unified opportunity discovery, and privacy-preserving regional skill intelligence for government-backed training.

## 2. Inspected Development Environment

Inspected directly on 2026-12-16 before committing to any framework or dependencies:

| Component | Inspected Result | Notes / Impact |
|---|---|---|
| OS | Windows 11 (Build 26100.10248) | 64-bit x64 |
| Shell | Windows PowerShell 5.1 (`5.1.26100.10248`) | Use `;` instead of `&&`; invoke `npm.cmd` / `npx.cmd` instead of `npm` / `npx` (`npm.ps1` causes `spawn npm ENOENT` in subprocesses) |
| Node.js | `v24.18.0` | Installed at `C:\Program Files\nodejs\node.exe` |
| npm | `11.16.0` | `C:\Program Files\nodejs\npm.cmd` |
| WDAC / Device Guard | `UsermodeCodeIntegrityPolicyEnforcementStatus = 2` (Enforced), `CodeIntegrityPolicyEnforcementStatus = 2` | Blocks unsigned native `.node` / `.exe` binaries such as `@next/swc-win32-x64-msvc` |
| Git CLI | **Not Installed** in PATH or standard directories | `git --version` failed; neither Git for Windows nor WSL distros are present. Local `.git` metadata initialized without altering Windows security or requiring admin UAC. Install Git for Windows before pushing to GitHub. |
| Python | WindowsApps shim only | Not used for core runtime; Node/TS handles backend and AI SDKs |
| Workspace State | Empty folder (`c:\Users\shann\OneDrive\Desktop\vayuthon`) | Clean greenfield start |

## 3. Framework Selection & Compatibility Verification

### Why Next.js Was Replaced
A prior Next.js setup failed due to:
1. Windows Application Control blocking `@next/swc-win32-x64-msvc`
2. Subprocess execution errors (`spawn npm ENOENT`) from PowerShell `npm.ps1` wrapper resolution

### Verified Compatible Stack (Tested in Sandbox Prior to Project Init)
- `vite@8.4.4` + `@esbuild/win32-x64/esbuild.exe` (`0.28.2`) — executed and built with exit code `0`
- `@tailwindcss/vite` (`tailwindcss@4.3.5`) — compiled CSS cleanly with exit code `0`
- `react@19.3.1`, `react-dom@19.3.1`, `react-router-dom@7.18.7` — zero peer conflicts
- `recharts@3.11.3`, `lucide-react@1.93.0` — compatible with React 19
- `express@5.3.0`, `tsx@4.23.16`, `typescript@7.0.2`, `@supabase/supabase-js@2.120.1` — executed cleanly with exit code `0`

### Architectural Benefit of React + Vite + Express Monorepo
1. **Clean Separation of Concerns:** Frontend (`apps/web`) handles UI, routing, accessibility, client camera consent & MediaPipe frames; Backend (`apps/api`) handles RBAC authorization, Gemini AI orchestration, OCR, fraud checks, and Supabase service-role aggregation.
2. **Zero Lock-in & Windows Security Respect:** Runs strictly within existing Windows Application Control policies without disabling any security features.
3. **Deployment Ready:** Frontend deploys cleanly as a static Vite build on Vercel; Backend deploys as Node/Express or Vercel serverless adapter; Database/Auth/Storage run on Supabase.

## 4. Non-Negotiable Engineering & Privacy Rules

1. **Zero Student PII in Government Portal:** Government officials only query aggregated regional materialized views / RPC endpoints enforcing a minimum cohort threshold (k-anonymity, `n >= 10` per district/skill cell) and NEVER receive student names, emails, phone numbers, Aadhaar/ID numbers, resumes, or individual assessment recordings.
2. **No Secret Keys in Frontend:** `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, and `JWT_SECRET` live strictly in `apps/api`.
3. **Consent-First Verification:** Camera proctoring requires explicit informed consent and always provides an alternative supervised assessment path. Suspicious flags always route to human review before rejection.
4. **No Fake Data or Dead UI:** Every component renders real API state, empty states, or clearly labeled Phase-gated architectural states—never fabricated production statistics.
5. **Simulated Integrations Clearly Labeled:** Where third-party institutional APIs (e.g., official LinkedIn API scopes, government DigiLocker/NCS feeds) require partner credentials not yet provisioned, mocks/adapters are strictly tagged `SIMULATED_ADAPTER` in code and UI.
6. **Public Homepage vs. Internal Foundation Shell Separation:** The Phase 1 Foundation Overview (`/` in Phase 1) is an internal development dashboard and must **not** become the final public homepage. Starting in Phase 2, preserve it behind a separate internal route (e.g., `/dev/foundation`), and build `/` as a public-facing opportunity discovery portal (Jobs, Internships, Competitions, Government Jobs, Learning, Practice, Mentorship, and Career Intelligence) that never exposes internal architecture, database details, API health telemetry, or development phase labels to public users.

## 5. Current Status Summary

- **Phase 1 (Complete & Audited):** Environment inspection, stack finalization, documentation, workspace initialization (`@yuva-bharath/shared`, `@yuva-bharath/api`, `@yuva-bharath/web`), and Phase 1 shell verified in Playwright (`0` console errors, responsive across desktop/tablet/mobile).
- **Phase 2A (Complete — Local PostgreSQL Verified; Live Supabase Pending User Credentials):**
  - Implemented ordered PostgreSQL migrations (`0001`–`0004`) covering 91 normalized tables across all 7 portals, 100% RLS coverage (`91/91` tables), anti-escalation triggers, assessment answer protection, cross-org isolation, and Government zero-PII k-anonymous (`n >= 10` + complementary differencing suppression) analytics RPCs.
  - Hardened API endpoints (`express-rate-limit`, restricted `/meta/*`, sanitized public `/health`, `400 INVALID_JSON` handling) and added modular Supabase client factories (`apps/web/src/lib/supabase.ts` & `apps/api/src/lib/supabase.ts`).
  - **Live Database Status:** Not yet connected to live Supabase cloud (`apps/api/.env` and `apps/web/.env` require user-created project credentials per `SUPABASE_SETUP.md`).
- **Next Phase (Phase 2B & 2C):** User connects live Supabase credentials and applies migrations `0001`–`0004`; then implement Supabase Auth (Email + Google OAuth), role onboarding, Admin verification, move Foundation Overview to `/dev/foundation`, and build the public Opportunity Discovery homepage at `/`.
