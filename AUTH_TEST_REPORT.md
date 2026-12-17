# AUTH_TEST_REPORT — Phase 2B Verification

**Date:** 2026-12-16  
**Environment:** Local Windows 11 (`apps/web` on `localhost:5173`, `apps/api` on `localhost:4000`, live Supabase connected)

## 1. Automated Checks Executed
- **TypeScript (`npm.cmd run typecheck`):** Passed (`0` errors across `@yuva-bharath/shared`, `@yuva-bharath/api`, `@yuva-bharath/web`).
- **Production Build (`npm.cmd run build`):** Passed (`vite build` completed in `3.14s`, exit code `0`).
- **API RBAC Fail-Closed Checks:**
  - `GET /api/v1/health` -> `200 OK`
  - `GET /api/v1/auth/me` (unauthenticated) -> `401 UNAUTHORIZED`
  - `GET /api/v1/government/regional-summary` (unauthenticated) -> `401 UNAUTHORIZED`
  - `GET /api/v1/internal/diagnostics` (unauthenticated) -> `401 UNAUTHORIZED`

## 2. Manual Verification Required
- **Google OAuth:** Requires Google Cloud OAuth Client ID/Secret configured in Supabase Dashboard per `GOOGLE_OAUTH_SETUP.md`.
- **Email Verification & Password Reset:** Requires live SMTP / Supabase Auth email delivery in browser.
