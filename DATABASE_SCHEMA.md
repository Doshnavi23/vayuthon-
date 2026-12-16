# DATABASE_SCHEMA — YUVA BHARATH (PostgreSQL / Supabase)

All tables reside in PostgreSQL (Supabase) with strict **Row Level Security (RLS)** enabled on every user-facing table. A baseline SQL migration blueprint is included at [0001_initial_schema.sql](./supabase/migrations/0001_initial_schema.sql).

---

## 1. Entity Relationship Overview

```text
auth.users (Supabase Auth)
  └── profiles (1:1, role, verification_status, state_code, district_code)
        ├── student_profiles (1:1)
        │     ├── resumes (1:N)
        │     ├── digital_twins (1:1)
        │     ├── learning_roadmaps (1:N)
        │     ├── verification_sessions (1:N) ──> skill_badges (1:N, qr_hash)
        │     ├── smart_application_drafts (1:N)
        │     └── applications (1:N)
        ├── organizations (M:N via organization_members: recruiter, organizer, college)
        │     ├── opportunities (1:N: jobs, internships, govt, scholarships, workshops)
        │     └── events (1:N: hackathons, ideathons, coding/business competitions)
        │           ├── event_rounds -> event_teams -> event_submissions -> event_scores
        │           └── certificates
        ├── mentor_profiles (1:1) ──> mentorship_sessions & assignments
        ├── government_jurisdictions (1:1 for role='government')
        │     └── regional_training_programs ──> ai_generated_courses ──> training_enrollments
        └── audit_logs & fraud_reports
```

---

## 2. Core Table Specifications

### 2.1 Identity, Roles & Geography
- **`profiles`**: `id (uuid PK -> auth.users.id)`, `email`, `full_name`, `phone`, `role (user_role enum)`, `verification_status (pending | under_review | verified | rejected | suspended)`, `preferred_language (en, hi, ta, te, kn, ml, mr, bn, gu, pa, or)`, `state_code`, `district_code`, `created_at`, `updated_at`.
- **`states_districts`**: Reference table of Indian states/UTs and districts (`state_code`, `state_name`, `district_code`, `district_name`, `region_zone`).
- **`organizations`**: `id`, `org_type (company | college | organizer_body | training_partner)`, `name`, `registration_identifier (CIN/GSTIN/AISHE)`, `official_domain`, `website_url`, `state_code`, `district_code`, `verification_status`, `verified_by`, `verified_at`.
- **`organization_members`**: `id`, `organization_id`, `user_id`, `member_role (owner | manager | judge | tpo)`, `created_at`.

### 2.2 Student Empowerment & AI Career Digital Twin
- **`student_profiles`**: `user_id (PK)`, `college_id (nullable FK -> organizations)`, `department`, `degree`, `graduation_year`, `cgpa`, `career_interests (text[])`, `target_roles (text[])`, `portfolio_slug (unique)`, `portfolio_config (jsonb)`, `consent_camera_default (boolean)`, `linkedin_connected (boolean)`.
- **`resumes`**: `id`, `student_id`, `storage_path` (private bucket), `file_name`, `mime_type`, `file_size_bytes`, `parsed_payload (jsonb)`, `ats_score (numeric)`, `ats_breakdown (jsonb)`, `is_primary (boolean)`, `created_at`.
- **`digital_twins`**: `student_id (PK)`, `readiness_score (0..100)`, `claimed_skills (jsonb)`, `verified_skills (jsonb)`, `skill_gaps (jsonb)`, `career_simulations (jsonb)`, `last_recomputed_at`.
- **`learning_roadmaps`**: `id`, `student_id`, `target_role`, `milestones (jsonb)`, `progress_pct`, `status`, `created_at`, `updated_at`.

### 2.3 Skill Taxonomy & Evidence-Based Verification
- **`skills_catalog`**: `id`, `slug (unique)`, `name`, `category (software | core_eng | data_ai | business | govt_aptitude | soft_skill)`, `domain_tags (text[])`.
- **`verification_sessions`**: `id`, `student_id`, `skill_id`, `mode (camera_proctored | supervised_center)`, `consent_accepted_at`, `consent_version`, `question_seed`, `coding_submission (jsonb)`, `viva_transcript (jsonb)`, `tab_switch_count (int)`, `presence_anomaly_count (int)`, `risk_score (numeric)`, `status (in_progress | submitted | flagged_for_review | passed | failed)`, `reviewed_by`, `review_notes`, `completed_at`.
- **`skill_badges`**: `id`, `student_id`, `skill_id`, `verification_session_id`, `badge_level (foundational | proficient | expert)`, `score (numeric)`, `qr_verification_hash (unique text)`, `issued_at`, `expires_at`, `revoked_at`.

### 2.4 Opportunity Ecosystem & Smart Application Engine
- **`opportunities`**: `id`, `posted_by_org_id`, `posted_by_user_id`, `category (central_govt | state_govt | private_software | private_non_software | internship | scholarship | higher_ed | certification | workshop | practice_assessment)`, `title`, `description`, `required_skills (uuid[])`, `eligibility_rules (jsonb)`, `location_state`, `location_district`, `is_remote`, `stipend_or_salary (jsonb)`, `application_deadline`, `external_apply_url`, `fraud_risk_score (numeric)`, `moderation_status (pending | approved | flagged | rejected)`, `created_at`.
- **`smart_application_drafts`**: `id`, `student_id`, `opportunity_id`, `form_state (jsonb)` (DraftBack server snapshot), `formready_report (jsonb)` (missing/invalid doc checks), `privacysafe_alerts (jsonb)` (redacted PII warnings), `conflict_alerts (jsonb)`, `updated_at`.
- **`applications`**: `id`, `student_id`, `opportunity_id`, `resume_id`, `attached_badge_ids (uuid[])`, `cover_letter_text`, `status (submitted | shortlisted | assessment | interview | offered | rejected | withdrawn)`, `rejection_feedback`, `recovery_plan_id`, `submitted_at`, `updated_at`.

### 2.5 Competitions, Hackathons & Mentorship
- **`events`**: `id`, `organizer_org_id`, `event_type (hackathon | coding_comp | ideathon | business_comp)`, `title`, `rounds_config (jsonb)`, `max_team_size`, `registration_deadline`, `status`.
- **`event_teams`**, **`event_team_members`**, **`event_submissions`**, **`event_judges`**, **`event_certificates`** (verifiable via `qr_verification_hash`).
- **`mentor_profiles`**, **`mentorship_sessions`**, **`mentor_assignments`**.

### 2.6 Government Regional Skill Intelligence & Training Loop
- **`government_jurisdictions`**: `user_id (PK)`, `level (central | state | district)`, `state_code`, `district_code`, `department_name`, `official_id_number_hash`, `authorized_by`, `authorized_at`.
- **`regional_training_programs`**: `id`, `state_code`, `district_code`, `target_skill_id`, `gap_severity_score`, `title`, `approval_status (ai_draft | district_review | state_approved | active | completed | rejected)`, `approved_by`, `approved_at`, `allocated_center_org_id`, `capacity`, `created_at`.
- **`ai_generated_courses`**: `id`, `program_id`, `language_code`, `syllabus (jsonb)`, `modules (jsonb)`, `assessment_blueprint (jsonb)`, `generated_model`, `reviewed_by_expert`, `created_at`.
- **`training_enrollments`**: `id`, `program_id`, `student_id`, `status (enrolled | in_progress | completed | dropped)`, `pre_score`, `post_score`, `employment_outcome (placed | interning | upskilled | seeking)`, `completed_at`.

### 2.7 Privacy-Preserving Analytical Views (Zero PII)
- **`v_regional_skill_gaps`**: Aggregates `(state_code, district_code, skill_id, student_count, verified_count, avg_readiness, open_opportunity_demand)` with `HAVING COUNT(DISTINCT student_id) >= 10` (k-anonymity). Contains zero personal columns.
- **`v_regional_training_outcomes`**: Aggregates `(state_code, district_code, program_id, enrolled_count, completion_rate, avg_skill_gain, placement_rate)` with `HAVING COUNT(*) >= 10`.

### 2.8 Governance, Fraud & Audit
- **`fraud_reports`**: `id`, `reporter_user_id`, `target_type (opportunity | organization | user | verification)`, `target_id`, `reason_code`, `evidence_notes`, `status (open | investigating | resolved_action_taken | dismissed)`, `resolved_by`, `created_at`.
- **`audit_logs`**: `id`, `actor_user_id`, `actor_role`, `action`, `resource_type`, `resource_id`, `metadata (jsonb)`, `ip_hash`, `created_at` (append-only; updates/deletes denied via trigger & RLS).

---

## 3. Indexing & Performance Strategy

- GIN indexes on `opportunities.required_skills`, `digital_twins.verified_skills`, and `resumes.parsed_payload` for rapid matching.
- Composite B-Tree indexes on `(state_code, district_code, category)` for regional opportunity and skill analytics.
- Unique index on `skill_badges(qr_verification_hash)` for sub-10ms public QR verification.
