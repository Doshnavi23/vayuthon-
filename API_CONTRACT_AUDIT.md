# API_CONTRACT_AUDIT — YUVA BHARATH

**Date:** 2026-12-17

## Discrepancies Found & Fixed
1. **`LearningRoadmap.tsx` & `MockInterview.tsx` AI Endpoint Mismatch:**
   - **Found:** Both components called `POST /ai/assistant`, which is not a registered backend route.
   - **Fixed:** Updated both components to call `POST /workflows/ai-assist` and surface `{ mode, reply }` (`gemini_live` vs `rule_based_fallback`).
2. **Verified Frontend-to-Backend Contracts:**
   - `GET /locations/states`, `GET /locations/districts`, `GET /locations/institutions` -> `apps/api/src/routes/locations.ts`
   - `PUT /student/profile`, `GET /auth/me` -> `apps/api/src/routes/auth.ts`
   - `POST /workflows/ai-assist`, `GET /workflows/notifications`, `POST /workflows/opportunities`, `GET /workflows/admin/verifications` -> `apps/api/src/routes/workflows.ts`
   - `POST /resumes/parse`, `GET /resumes`, `POST /resumes` -> `apps/api/src/routes/resumes.ts`
