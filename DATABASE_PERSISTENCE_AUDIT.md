# DATABASE_PERSISTENCE_AUDIT — YUVA BHARATH

**Date:** 2026-12-17

## Verified Persistence
- **Supabase PostgreSQL:** 91 tables with Row Level Security (RLS) enabled.
- **Location & Institution Data (`0005`):** `36` states, `781` LGD districts, `70,011` AISHE institutions.
- **Private Storage (`0006`):** `student-resumes` private bucket + `resume_versions` table.
- **Student Profile & Modules:** `portfolio_config` persists `avatarUrl`, `documentVault`, `settings`, `roadmapCompletedDays`, `assessmentResults`, `technicalSkills`, `projects`, `internships`, `certifications`, and `educationHistory`.
