# API_DESIGN — YUVA BHARATH REST & AI Gateway

**Base URL (Dev):** `http://localhost:4000/api/v1`  
**Base URL (Prod):** `https://<api-domain>/api/v1`  
**Content-Type:** `application/json` (except `multipart/form-data` for file uploads)

---

## 1. Standard Response Envelope

Every endpoint returns a deterministic JSON envelope:

```json
// Success
{
  "success": true,
  "data": { ... },
  "meta": {
    "requestId": "req_01J...",
    "timestamp": "2026-12-16T08:30:00.000Z",
    "pagination": { "page": 1, "pageSize": 20, "total": 140 }
  }
}

// Error
{
  "success": false,
  "error": {
    "code": "FORBIDDEN_ROLE",
    "message": "Your role does not permit access to this resource.",
    "details": null
  },
  "meta": {
    "requestId": "req_01J...",
    "timestamp": "2026-12-16T08:30:00.000Z"
  }
}
```

## 2. Authentication & Security Headers

- **`Authorization: Bearer <supabase_access_token>`** required on all protected routes.
- **Rate Limiting:**
  - Standard API: `120 req/min` per user/IP
  - AI endpoints (`/ai/*`, `/resume/parse`, `/government/courses/generate`): `15 req/min` per user
  - Public QR verification (`/public/verify/:hash`): `60 req/min` per IP
- **Validation:** Every `POST`, `PUT`, and `PATCH` body is validated with shared Zod schemas from `@yuva-bharath/shared`. Invalid payloads return `400 VALIDATION_ERROR`.

---

## 3. Endpoint Inventory (Phases 1–8)

### 3.1 System & Restricted Metadata Endpoints
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/health` | Public | Basic operational health (`service`, `status`, `version`, `uptimeSeconds` — zero config flags) |
| `GET` | `/api/v1/meta/architecture` | Admin / Dev Header | Restricted architecture & 15-stage Core Loop metadata (`401` if unauthenticated in prod) |
| `GET` | `/api/v1/meta/roles` | Admin / Dev Header | Restricted canonical RBAC role & permission capability matrix |
| `GET` | `/api/v1/internal/diagnostics` | `admin` | Authenticated admin diagnostics (`environment`, `supabaseConfigured`, `geminiConfigured`) |
| `GET` | `/api/v1/public/verify/:hash` | Public | (Phase 4) Verifies a `skill_badge` or `competition_certificate` QR hash without leaking PII |

### 3.2 Auth & Profile (Phase 2)
| Method | Endpoint | Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/auth/me` | Any Auth | Current user profile, verified status, and jurisdiction/organization context |
| `POST` | `/api/v1/auth/onboarding` | Any Auth | Completes role selection (`student` active; institutional roles enter `under_review`) |
| `PATCH` | `/api/v1/auth/profile` | Any Auth | Update language, state/district, and notification preferences |

### 3.3 Student Empowerment & Digital Twin (Phase 3)
| Method | Endpoint | Role | Description |
|---|---|---|---|
| `POST` | `/api/v1/student/resumes` | `student` | Upload resume to private storage + trigger Gemini parsing & ATS scoring |
| `GET` | `/api/v1/student/digital-twin` | `student` | Fetch AI Career Digital Twin, skill gaps, and readiness index |
| `POST` | `/api/v1/student/digital-twin/simulate` | `student` | Simulate career paths & skill acquisition impact |
| `GET` | `/api/v1/student/roadmap` | `student` | Personalized learning roadmap with milestone tracking |
| `POST` | `/api/v1/student/assistant/chat` | `student` | Multilingual AI career assistant & voice transcript support |
| `POST` | `/api/v1/student/cover-letter` | `student` | Generate tailored cover letter for a target opportunity |
| `GET` | `/api/v1/student/portfolio` | `student` | Generate/update verifiable student portfolio configuration |

### 3.4 Skill Verification Module (Phase 4)
| Method | Endpoint | Role | Description |
|---|---|---|---|
| `POST` | `/api/v1/verifications/sessions` | `student` | Start verification session after recording explicit camera/alternative consent |
| `POST` | `/api/v1/verifications/sessions/:id/telemetry` | `student` | Submit tab-switch events & MediaPipe presence summary (no raw video stored) |
| `POST` | `/api/v1/verifications/sessions/:id/submit` | `student` | Submit coding/assessment responses -> triggers AI follow-up viva |
| `POST` | `/api/v1/verifications/sessions/:id/viva` | `student` | Submit viva answers -> computes score or escalates to human review |
| `GET` | `/api/v1/verifications/reviews` | `mentor`/`admin` | Queue of flagged verification sessions requiring human review |
| `POST` | `/api/v1/verifications/reviews/:id/decide` | `mentor`/`admin` | Approve/reject flagged session -> issues QR `skill_badge` & updates Digital Twin |

### 3.5 Opportunity Ecosystem & Smart Application Engine (Phase 5)
| Method | Endpoint | Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/opportunities` | Public/Auth | Search & filter across all 10+ opportunity categories + personalized match scores |
| `POST` | `/api/v1/smart-apply/preflight` | `student` | Runs **FormReady**, **PrivacySafe**, **Document Conflict**, and **Fake Opportunity** checks |
| `PUT` | `/api/v1/smart-apply/drafts/:opportunityId` | `student` | **DraftBack** encrypted server snapshot sync |
| `POST` | `/api/v1/applications` | `student` | Submit verified application with selected badges & cover letter |
| `GET` | `/api/v1/applications/recovery` | `student` | **Opportunity Loss Detector** & **Rejection Recovery Engine** recommendations |

### 3.6 Recruiter, Organizer, College & Mentor Portals (Phase 6)
| Method | Endpoint | Role | Description |
|---|---|---|---|
| `POST` | `/api/v1/recruiter/opportunities` | `recruiter` (verified) | Post job, internship, or industry challenge |
| `GET` | `/api/v1/recruiter/talent-match/:opportunityId` | `recruiter` (verified) | Explainable AI candidate matching on verified skills |
| `PATCH` | `/api/v1/recruiter/applications/:id` | `recruiter` (verified) | Shortlist, schedule interview, submit hiring feedback |
| `POST` | `/api/v1/organizer/events` | `organizer` (verified) | Create hackathon/ideathon/coding/business competition |
| `POST` | `/api/v1/organizer/events/:id/certificates` | `organizer` (verified) | Issue QR-verifiable participant/winner certificates |
| `GET` | `/api/v1/college/analytics` | `college` (verified) | Department readiness, skill gaps, placement analytics |
| `GET` | `/api/v1/mentor/matches` | `mentor` (verified) | AI-matched students, scheduled sessions, assignments |

### 3.7 Government Regional Skill Intelligence & Admin Portals (Phase 7)
| Method | Endpoint | Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/government/heatmap` | `government` (authorized) | State/district India skill heatmap (`k >= 10` aggregated only, zero PII) |
| `GET` | `/api/v1/government/skill-gaps` | `government` (authorized) | Regional skill supply vs. industry demand comparison |
| `POST` | `/api/v1/government/courses/generate` | `government` (authorized) | AI-generated regional training program, syllabus & regional language modules |
| `POST` | `/api/v1/government/programs/:id/approve` | `government` (authorized) | Multi-step approval & training center allocation |
| `GET` | `/api/v1/government/outcomes` | `government` (authorized) | Aggregated enrollment, skill gain, and employment outcomes |
| `GET` | `/api/v1/admin/verifications` | `admin` | Pending organizations, colleges, mentors, and government authorizations |
| `POST` | `/api/v1/admin/verifications/:id/decision` | `admin` | Approve/reject entity or authorize government jurisdiction |
| `GET` | `/api/v1/admin/fraud-reports` | `admin` | Fraud & fake opportunity queue |
| `GET` | `/api/v1/admin/audit-logs` | `admin` | Immutable platform audit log stream |
