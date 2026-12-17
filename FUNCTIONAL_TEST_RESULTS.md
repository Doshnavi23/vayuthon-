# FUNCTIONAL_TEST_RESULTS — YUVA BHARATH

**Date:** 2026-12-17

## Executed Checks
1. **Workspace Typecheck (`npm.cmd run typecheck`):** PASS (`0` errors across `@yuva-bharath/shared`, `@yuva-bharath/api`, `@yuva-bharath/web`).
2. **Production Build (`npm.cmd run build`):** PASS (`2936` modules transformed, lazy-loaded portal chunks).
3. **5-Viewport Playwright Public Audit (`360px`, `390px`, `768px`, `1366px`, `1920px`):** PASS (`0` horizontal overflows across `/`, `/opportunities/jobs`, `/auth`; 7 hero slides `naturalWidth: 1344`).
4. **API Authorization Smoke Test (`http://localhost:4000`):** PASS (`200` on public routes, `401` on protected routes).
5. **Authenticated 7-Portal E2E & Live Gemini Runtime:** `BLOCKED` (requires live authenticated role sessions).
