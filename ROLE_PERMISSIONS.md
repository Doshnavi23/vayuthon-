# ROLE_PERMISSIONS — Seven-Role RBAC & Security Matrix

YUVA BHARATH enforces strict server-side Role-Based Access Control (RBAC), organization/official verification gates, and PostgreSQL Row Level Security (RLS).

---

## 1. Seven Roles & Verification Requirements

| Role ID | Display Name | Onboarding Verification Gate | Primary Portal Route |
|---|---|---|---|
| `student` | Student | Email / Google OAuth verified | `/portal/student` |
| `recruiter` | Recruiter / Business | Admin verification of company domain, CIN/GSTIN or corporate proof | `/portal/recruiter` |
| `organizer` | Event Organizer | Admin verification of organization/institution | `/portal/organizer` |
| `college` | College / Institution | Admin verification of AISHE / UGC / AICTE institutional code | `/portal/college` |
| `mentor` | Mentor | Admin/panel verification of credentials & domain experience | `/portal/mentor` |
| `government` | Government Official | **Strict Admin Authorization** + state/district jurisdiction scope assignment | `/portal/government` |
| `admin` | Platform Administrator | Hardware/MFA-protected internal provisioning (never self-registered) | `/portal/admin` |

> **Security Rule:** Self-registration via `/auth/register` NEVER allows creating `admin` accounts, and `government` accounts remain locked in `pending_authorization` until explicitly authorized and scoped to a `state_code` / `district_code` by a verified `admin`.

---

## 2. Granular Permission Matrix

Legend:
- `OWN` = Read/write strictly own records
- `INST` = Scoped to own verified institution/organization
- `JURIS` = Scoped to authorized state/district (aggregated only, zero PII)
- `MOD` = Moderation / platform-wide administrative scope
- `PUBLIC` = Publicly discoverable / verifiable (e.g., QR badge lookup)
- `—` = Explicitly denied (HTTP `403 Forbidden` + RLS deny)

| Capability / Resource | Student | Recruiter | Organizer | College | Mentor | Government | Admin |
|---|---|---|---|---|---|---|---|
| **Own Profile & Auth Session** | `OWN` | `OWN` | `OWN` | `OWN` | `OWN` | `OWN` | `OWN` |
| **Resumes & Private Documents** | `OWN` | Applied candidates only (with consent) | — | — | Mentee-shared only | **DENIED (Zero PII)** | Fraud audit w/ log |
| **AI Career Digital Twin** | `OWN` | Summary match score only (no private docs) | — | Aggregated dept readiness + opted-in students | Mentee-shared Twin | **DENIED (Aggregated only)** | Read metadata |
| **Smart Application Engine (DraftBack/FormReady/PrivacySafe)** | `OWN` | — | — | — | — | — | — |
| **Skill Verification Session (Take Test / Consent)** | `OWN` | — | — | — | Endorse / Review | — | Audit |
| **Suspicious Verification Human Review** | — | — | — | — | Assigned domain | — | `MOD` |
| **QR Badge Public Verification** | `PUBLIC` | `PUBLIC` | `PUBLIC` | `PUBLIC` | `PUBLIC` | `PUBLIC` | `PUBLIC` |
| **Opportunity Discovery & Search** | `PUBLIC` | `PUBLIC` | `PUBLIC` | `PUBLIC` | `PUBLIC` | `PUBLIC` | `MOD` |
| **Post Jobs / Internships / Challenges** | — | `INST` (Verified) | — | Placement drives (`INST`) | — | Training cohorts (`JURIS`) | `MOD` |
| **Manage Applications & Shortlisting** | `OWN` (apply/withdraw) | `INST` (own postings) | — | Campus drives (`INST`) | — | Cohort enrollment (`JURIS`) | `MOD` |
| **Create & Run Competitions / Hackathons** | Register / Submit | Sponsor challenge | `INST` (own events) | Campus events (`INST`) | Judge (if assigned) | — | `MOD` |
| **College Student & Dept Analytics** | — | — | — | `INST` (own college) | — | — | Read |
| **Mentor Sessions & Assignments** | Book / Submit (`OWN`) | — | — | — | `OWN` (own mentees) | — | `MOD` |
| **India Skill Heatmap & Regional Gap Analytics** | — | — | — | — | — | `JURIS` (k >= 10 aggregated) | Full aggregated |
| **AI Regional Training & Course Generation** | Enroll in approved | — | — | — | — | `JURIS` (Draft -> Approve -> Allocate) | `MOD` |
| **Verify Companies / Colleges / Organizers / Mentors** | — | — | — | — | — | — | `MOD` |
| **Authorize Government Jurisdictions** | — | — | — | — | — | — | `MOD` |
| **Fake Opportunity Moderation & Audit Logs** | Report fraud | — | — | — | — | — | `MOD` |

---

## 3. Server-Side Enforcement Pipeline

Every protected API request passes through four sequential middleware layers in `apps/api`:

1. `authenticateUser`: Validates Supabase Bearer JWT; rejects expired/tampered tokens (`401`).
2. `loadAccountContext`: Fetches `profiles` row (`role`, `verification_status`, `is_suspended`, `jurisdiction_state`, `jurisdiction_district`, `organization_id`) directly from PostgreSQL. Rejects suspended accounts (`403`).
3. `requirePermission(permissionKey)`: Checks `ROLE_PERMISSIONS` matrix from `@yuva-bharath/shared`. Rejects unauthorized roles (`403`).
4. `requireVerifiedEntity` (for non-student institutional portals): Ensures `verification_status === 'verified'` before permitting writes or talent access (`403`).

## 4. Government Zero-PII Guarantee

- Government endpoints **never** query `students`, `resumes`, `applications`, `documents`, or `verification_sessions` directly.
- All government queries run exclusively against SQL views/RPCs (`analytics_regional_skill_gaps`, `analytics_regional_outcomes`) that:
  - Strip all personal identifiers
  - Enforce `student_count >= 10` (k-anonymity threshold)
  - Scope rows by `state_code` (and `district_code` if official is district-scoped)
  - Log every regional intelligence query in `audit_logs`
