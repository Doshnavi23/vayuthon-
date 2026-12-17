# ROLE_AUTHORIZATION_TEST_REPORT — YUVA BHARATH

**Date:** 2026-12-17

## Observed HTTP Authorization Results (`http://localhost:4000`)
| Method | Endpoint | Expected | Observed | Result |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/health` | `200` | `200` | PASS |
| `GET` | `/api/v1/locations/states` | `200` | `200` | PASS |
| `GET` | `/api/v1/auth/me` | `401` | `401` | PASS |
| `GET` | `/api/v1/workflows/notifications` | `401` | `401` | PASS |
| `POST` | `/api/v1/workflows/ai-assist` | `401` | `401` | PASS |
| `GET` | `/api/v1/workflows/admin/verifications` | `401` | `401` | PASS |

## Cross-Role Authenticated Matrix
- **Status:** `BLOCKED` for automated multi-role E2E without live role-specific test credentials (Student, Recruiter, College, Organizer, Mentor, Government, Admin).
