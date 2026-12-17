# AUTH_SETUP — YUVA BHARATH Authentication & RBAC

## 1. Architecture
- **Frontend (`apps/web`):** Uses `@supabase/supabase-js` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`). Never stores or accesses `SUPABASE_SERVICE_ROLE_KEY`.
- **Backend (`apps/api`):** `authenticateUser` in `apps/api/src/middleware/rbac.ts` verifies the caller's `Authorization: Bearer <token>` via `supabase.auth.getUser(token)` using a user-scoped client (`createSupabaseUserClient(token)`), then loads the authoritative `role` and `verification_status` from `public.profiles`.
- **Database:** 91 tables in `public` with 100% RLS enabled.

## 2. Public vs. Restricted Roles
- **Public Registration (`/auth` -> `/onboarding`):** `student`, `recruiter`, `organizer`, `college`, `mentor`.
- **Government:** Invitation-only + `government_jurisdictions` authorization.
- **Admin:** Provisioned internally via Supabase Dashboard / SQL; never available in public registration.
