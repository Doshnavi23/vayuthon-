# YUVA BHARATH — Website Functional Audit

## Summary
- **Total public routes inspected in Playwright (Desktop 1366×800 & Mobile 390×844):** 8 (`/`, `/opportunities/jobs`, `/opportunities/internships`, `/opportunities/competitions`, `/opportunities/government-jobs`, `/opportunities/courses`, `/opportunities/mentors`, `/auth`)
- **Total portal modules inspected in source:** 7 (`StudentPortal`, `RecruiterPortal`, `CollegePortal`, `OrganizerPortal`, `MentorPortal`, `GovernmentPortal`, `AdminPortal`)
- **Console errors (public routes):** 0
- **Failed network requests (public routes):** 0
- **Horizontal overflow (desktop & mobile):** 0
- **Broken images (public routes):** 0

## Problems Discovered & Fixed
1. **Portal Subsection Tab State Reset on Refresh / Browser Back:**
   - **Issue:** All seven portals (`StudentPortal.tsx`, `RecruiterPortal.tsx`, `CollegePortal.tsx`, `OrganizerPortal.tsx`, `MentorPortal.tsx`, `GovernmentPortal.tsx`, `AdminPortal.tsx`) stored `activeTab` in local `useState`, causing page refreshes to reset to `"dashboard"` and preventing Browser Back/Forward from navigating between subsections.
   - **Fix:** Created `apps/web/src/hooks/usePortalTab.ts` backed by React Router's `useSearchParams` (`?tab=...`) and wired it into all seven portals.
2. **Technical / Internal Jargon in User-Facing UI:**
   - **Issue:** `GovernmentPortal.tsx` displayed `"Zero-PII Jurisdiction Access"` in the sidebar.
   - **Fix:** Replaced with `"Regional Analytics Access"`.
3. **Navbar Logo & Wrapping (Fixed Prior to Audit):**
   - Renamed `yuva.webp.jpeg` to `yuva.webp` (and updated `BrandLogo.tsx` + `index.html` to `/yuva.png` with transparent styling as requested).
   - Added `whitespace-nowrap` to navbar links so `Government Jobs` never wraps.

## Portal-Wise Status Matrix
| Portal | URL Tab Persistence | Official Branding | Backend/DB Connected | Authenticated E2E Verified |
| --- | --- | --- | --- | --- |
| Public & Discovery | N/A (URL routes) | Yes | Yes | Yes (Playwright Desktop & Mobile) |
| Student | Yes (`?tab=`) | Yes | Yes | Partial (unauthenticated shell only in this pass) |
| Recruiter | Yes (`?tab=`) | Yes | Yes | Partial (code-verified) |
| College / TPO | Yes (`?tab=`) | Yes | Yes | Partial (code-verified) |
| Organizer | Yes (`?tab=`) | Yes | Yes | Partial (code-verified) |
| Mentor | Yes (`?tab=`) | Yes | Yes | Partial (code-verified) |
| Government | Yes (`?tab=`) | Yes | Yes | Partial (code-verified) |
| Admin | Yes (`?tab=`) | Yes | Yes | Partial (code-verified) |

## Unverified / Pending
- Authenticated end-to-end Playwright flows for each of the 7 role portals (requires role-specific test sessions).
- `apps/web/public/yuva.png` file placement on disk (code references updated to `/yuva.png`).
