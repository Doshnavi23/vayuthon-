# DATABASE_TRANSACTION_TEST_REPORT — YUVA BHARATH

**Date:** 2026-12-17

## Database State
- **Tables:** 91 tables with Row Level Security (RLS) enabled.
- **Reference Data (`0005`):** 36 states, 781 LGD districts, 70,011 AISHE institutions.
- **Private Storage (`0006`):** `student-resumes` private bucket + `resume_versions` table.
- **Concurrent Booking / Multi-Role Write Tests:** `BLOCKED` in automated pass without authenticated role test sessions; existing schema constraints preserved without reset.
