# SECURITY_VERIFICATION_REPORT — YUVA BHARATH

**Date:** 2026-12-17

## Security Posture
- **RLS Coverage:** 91/91 tables have RLS enabled.
- **Credential Hygiene:** Service-role and `GEMINI_API_KEY` remain strictly server-side in `apps/api/.env`; frontend uses `sb_publishable_` key only.
- **Government Anonymity:** Aggregate queries enforce `k >= 10` threshold.
- **Role Authorization:** `ProtectedRoute` on frontend + JWT & role middleware on backend.
