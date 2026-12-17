# DATABASE_SCHEMA — YUVA BHARATH (PostgreSQL / Supabase)

All **91** relational tables in `public` run on Supabase PostgreSQL with **100% Row Level Security (RLS)** enabled and default-deny grants enforced across ordered migrations (`0001`–`0004`). See [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md) and [DATABASE_SECURITY.md](./DATABASE_SECURITY.md).

---

## 1. Entity Relationship Diagram

```mermaid
erDiagram
  PROFILES ||--o| STUDENT_PROFILES : "student role"
  PROFILES ||--o| MENTOR_PROFILES : "mentor role"
  PROFILES ||--o| GOVERNMENT_JURISDICTIONS : "government role"
  PROFILES ||--o{ ROLE_ASSIGNMENTS : "has"
  PROFILES ||--o{ ORGANIZATION_MEMBERS : "joins"
  ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : "contains"
  ORGANIZATIONS ||--o{ OPPORTUNITIES : "posts"
  ORGANIZATIONS ||--o{ TRAINING_CENTERS : "operates"

  STUDENT_PROFILES ||--o{ STUDENT_SKILLS : "claims"
  SKILLS_CATALOG ||--o{ STUDENT_SKILLS : "defines"
  STUDENT_PROFILES ||--o| DIGITAL_TWINS : "models"
  DIGITAL_TWINS ||--o{ DIGITAL_TWIN_SNAPSHOTS : "versions"
  STUDENT_PROFILES ||--o{ SKILL_GAP_RECORDS : "tracks"
  STUDENT_PROFILES ||--o{ LEARNING_ROADMAPS : "follows"
  LEARNING_ROADMAPS ||--o{ LEARNING_MISSIONS : "contains"

  PROFILES ||--o{ DOCUMENTS : "owns"
  DOCUMENTS ||--o{ DOCUMENT_VERSIONS : "versions"
  DOCUMENTS ||--o{ DOCUMENT_SHARING_PERMISSIONS : "shares"
  STUDENT_PROFILES ||--o{ RESUMES : "uploads"

  ASSESSMENTS ||--o{ ASSESSMENT_QUESTIONS : "holds_answers_server_only"
  ASSESSMENTS ||--o{ VERIFICATION_SESSIONS : "evaluates"
  STUDENT_PROFILES ||--o{ VERIFICATION_SESSIONS : "attempts"
  VERIFICATION_SESSIONS ||--o{ SKILL_BADGES : "awards"

  OPPORTUNITIES ||--o| OPPORTUNITY_GOVERNMENT_JOBS : "subtype"
  OPPORTUNITIES ||--o| OPPORTUNITY_PRIVATE_JOBS : "subtype"
  OPPORTUNITIES ||--o| OPPORTUNITY_INTERNSHIPS : "subtype"
  OPPORTUNITIES ||--o| OPPORTUNITY_SCHOLARSHIPS : "subtype"
  OPPORTUNITIES ||--o| OPPORTUNITY_HIGHER_EDUCATION : "subtype"
  OPPORTUNITIES ||--o| OPPORTUNITY_COMPETITIONS : "subtype"
  OPPORTUNITIES ||--o{ APPLICATIONS : "receives"
  STUDENT_PROFILES ||--o{ APPLICATIONS : "submits"

  OPPORTUNITY_COMPETITIONS ||--o{ COMPETITION_ROUNDS : "schedules"
  OPPORTUNITY_COMPETITIONS ||--o{ COMPETITION_TEAMS : "hosts"
  COMPETITION_ROUNDS ||--o{ COMPETITION_SUBMISSIONS : "collects"
  COMPETITION_SUBMISSIONS ||--o{ COMPETITION_SCORES : "graded_by"

  REGIONAL_TRAINING_PROGRAMS ||--o{ AI_GENERATED_COURSES : "generates"
  AI_GENERATED_COURSES ||--o{ COURSE_MODULES : "splits"
  REGIONAL_TRAINING_PROGRAMS ||--o{ TRAINING_ENROLLMENTS : "enrolls"
  TRAINING_ENROLLMENTS ||--o| PROGRAM_COMPLETIONS : "records"
  TRAINING_ENROLLMENTS ||--o{ EMPLOYMENT_OUTCOMES : "tracks"
```

---

## 2. Ordered Migration Coverage (91 Tables)

- **`0001_initial_schema.sql`** (17 tables + baseline enums): `states_districts`, `profiles`, `organizations`, `organization_members`, `student_profiles`, `skills_catalog`, `resumes`, `digital_twins`, `verification_sessions`, `skill_badges`, `opportunities`, `smart_application_drafts`, `applications`, `government_jurisdictions`, `regional_training_programs`, `ai_generated_courses`, `audit_logs`.
- **`0002_domain_schema_expansion.sql`** (74 new tables + column/trigger expansions):
  - **Identity & Access:** `role_assignments`, `verification_requests`, `user_consents`, `user_preferences`, plus `audit_logs` immutability trigger.
  - **Student & Digital Twin:** `student_education`, `student_experiences`, `student_skills`, `student_certificates`, `student_projects`, `student_achievements`, `student_career_goals`, `digital_twin_snapshots`, `career_readiness_assessments`, `skill_gap_records`, `learning_roadmaps`, `learning_missions`.
  - **Document Management:** `documents`, `document_versions`, `document_verifications`, `document_sharing_permissions`, `privacy_review_records`.
  - **Skill Verification:** `assessments`, `assessment_questions`, `assessment_answers`, `practical_submissions`, `viva_responses`, `proctoring_consents`, `proctoring_events`, `verification_review_requests`, `verification_appeals`.
  - **Opportunities (Shared + Subtypes):** `opportunity_government_jobs`, `opportunity_private_jobs`, `opportunity_internships`, `opportunity_scholarships`, `opportunity_higher_education`, `opportunity_competitions`, `opportunity_eligibility`, `opportunity_skills`, `saved_opportunities`, `application_status_history`, `interview_schedules`, `recruiter_feedback`.
  - **Competition Management:** `competition_teams`, `competition_team_members`, `competition_team_invitations`, `competition_registrations`, `competition_rounds`, `competition_submissions`, `competition_judges`, `competition_evaluation_criteria`, `competition_scores`, `competition_results`, `competition_certificates`.
  - **Mentorship:** `mentor_profiles`, `mentor_expertise`, `mentor_availability`, `mentorship_requests`, `mentorship_sessions`, `mentor_assignments`, `mentorship_feedback`.
  - **Government Intelligence:** `regional_skill_statistics`, `industry_skill_demand`, `regional_skill_gaps`, `course_modules`, `government_approval_records`, `training_centers`, `training_enrollments`, `program_completions`, `employment_outcomes`.
  - **Platform Management:** `notifications`, `reports`, `fraud_review_records`, `complaints`, `activity_history`.
- **`0003_security_rls_and_grants.sql`:** Enables RLS across all 91 tables, revokes blanket privileges, installs anti-escalation triggers, adds `get_assessment_questions_for_session` & `verify_qr_credential` RPCs.
- **`0004_government_privacy_analytics.sql`:** Replaces `v_regional_skill_summary` (`security_invoker = true`) and adds jurisdiction-locked k-anonymous (`n >= 10`) RPCs `get_government_regional_skill_gaps` & `get_government_regional_outcomes` with complementary-set differencing suppression.
