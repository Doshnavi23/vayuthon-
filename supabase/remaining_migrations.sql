-- ============================================================================
-- YUVA BHARATH — Remaining Migrations (0002, 0003, 0004)
-- Single Transactional Installation File (Baseline: 0001_initial_schema.sql)
-- ============================================================================
-- Execute this file in the Supabase SQL Editor AFTER 0001_initial_schema.sql.
-- Do NOT rerun 0001_initial_schema.sql.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- STEP 1: Enable RLS on any existing unprotected tables from 0001
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND c.relrowsecurity = false
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', r.relname);
  END LOOP;
END $$;

-- STEP 2: 0002_domain_schema_expansion.sql
-- YUVA BHARATH — Phase 2A Migration 0002
-- Normalized Domain Schema Expansion Across All 7 Portals
-- Safe, additive, idempotent migration preserving 0001_initial_schema.sql.

-- =========================================================
-- 0. SHARED TIMESTAMP HELPER & AUDIT IMMUTABILITY
-- =========================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_logs is append-only and cannot be modified or deleted';
end;
$$;

drop trigger if exists trg_audit_logs_immutable on public.audit_logs;
create trigger trg_audit_logs_immutable
  before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- =========================================================
-- 1. IDENTITY AND ACCESS EXPANSION
-- =========================================================
alter table public.profiles
  add column if not exists is_active boolean not null default true,
  add column if not exists suspended_reason text,
  add column if not exists last_login_at timestamptz;

alter table public.organizations
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists deleted_at timestamptz;

alter table public.organization_members
  add column if not exists status text not null default 'active'
    check (status in ('invited', 'active', 'suspended', 'removed')),
  add column if not exists invited_by uuid references public.profiles(id),
  add column if not exists updated_at timestamptz not null default now();

alter table public.government_jurisdictions
  add column if not exists official_id_number_hash text,
  add column if not exists is_active boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.role_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.user_role not null,
  assigned_by uuid references public.profiles(id),
  reason text,
  is_active boolean not null default true,
  assigned_at timestamptz not null default now(),
  revoked_at timestamptz
);

create unique index if not exists uq_role_assignments_active
  on public.role_assignments (user_id, role)
  where is_active = true;

create table if not exists public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  applicant_user_id uuid not null references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete set null,
  requested_role public.user_role not null check (requested_role <> 'admin'),
  evidence_document_ids uuid[] not null default '{}',
  submitted_metadata jsonb not null default '{}'::jsonb,
  status public.verification_status not null default 'pending',
  reviewed_by uuid references public.profiles(id),
  review_notes text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  consent_type text not null check (
    consent_type in (
      'privacy_policy',
      'terms_of_service',
      'camera_proctoring',
      'data_sharing_recruiter',
      'data_sharing_college'
    )
  ),
  consent_version text not null,
  granted boolean not null,
  ip_hash text,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);

create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  preferred_language text not null default 'en',
  email_notifications boolean not null default true,
  sms_notifications boolean not null default false,
  voice_assistance_enabled boolean not null default false,
  high_contrast_mode boolean not null default false,
  updated_at timestamptz not null default now()
);

-- =========================================================
-- 2. STUDENT AND DIGITAL TWIN EXPANSION
-- =========================================================
alter table public.student_profiles
  add column if not exists headline text,
  add column if not exists bio text,
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.student_education (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  institution_name text not null,
  degree text not null,
  field_of_study text,
  start_year int check (start_year >= 1950 and start_year <= 2100),
  end_year int check (end_year >= 1950 and end_year <= 2100),
  grade_or_cgpa text,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.student_experiences (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  company_name text not null,
  title text not null,
  employment_type text not null check (employment_type in ('full_time', 'internship', 'part_time', 'freelance', 'apprenticeship')),
  start_date date not null,
  end_date date,
  is_current boolean not null default false,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.student_skills (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  skill_id uuid not null references public.skills_catalog(id) on delete restrict,
  proficiency_level text not null default 'beginner'
    check (proficiency_level in ('beginner', 'intermediate', 'advanced', 'expert')),
  source text not null default 'self_claimed'
    check (source in ('self_claimed', 'resume_parsed', 'verified_assessment', 'mentor_endorsed')),
  is_verified boolean not null default false,
  verified_badge_id uuid references public.skill_badges(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, skill_id)
);

create table if not exists public.student_projects (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  title text not null,
  description text not null,
  tech_stack text[] not null default '{}',
  repository_url text,
  live_url text,
  start_date date,
  end_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.student_achievements (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  title text not null,
  category text not null,
  issuer text,
  achieved_on date,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.student_career_goals (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  target_role text not null,
  target_industry text,
  preferred_states text[] not null default '{}',
  target_timeline_months int check (target_timeline_months > 0 and target_timeline_months <= 120),
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.digital_twin_snapshots (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  snapshot_version int not null check (snapshot_version > 0),
  readiness_score numeric(5,2) not null check (readiness_score >= 0 and readiness_score <= 100),
  verified_skill_count int not null default 0 check (verified_skill_count >= 0),
  claimed_skill_count int not null default 0 check (claimed_skill_count >= 0),
  snapshot_payload jsonb not null,
  trigger_reason text not null,
  created_at timestamptz not null default now(),
  unique (student_id, snapshot_version)
);

create table if not exists public.career_readiness_assessments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  target_role text not null,
  overall_score numeric(5,2) not null check (overall_score >= 0 and overall_score <= 100),
  technical_score numeric(5,2) not null check (technical_score >= 0 and technical_score <= 100),
  aptitude_score numeric(5,2) not null check (aptitude_score >= 0 and aptitude_score <= 100),
  communication_score numeric(5,2) not null check (communication_score >= 0 and communication_score <= 100),
  dimension_breakdown jsonb not null default '{}'::jsonb,
  assessed_at timestamptz not null default now()
);

create table if not exists public.skill_gap_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  skill_id uuid not null references public.skills_catalog(id) on delete restrict,
  target_role text not null,
  required_level text not null check (required_level in ('beginner', 'intermediate', 'advanced', 'expert')),
  current_level text check (current_level in ('none', 'beginner', 'intermediate', 'advanced', 'expert')),
  gap_status text not null check (gap_status in ('unassessed', 'demonstrated_gap', 'closing', 'closed')),
  gap_severity numeric(5,2) not null default 0 check (gap_severity >= 0 and gap_severity <= 100),
  identified_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (student_id, skill_id, target_role)
);

create table if not exists public.learning_roadmaps (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  target_role text not null,
  title text not null,
  progress_pct numeric(5,2) not null default 0 check (progress_pct >= 0 and progress_pct <= 100),
  status text not null default 'active' check (status in ('active', 'paused', 'completed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.learning_missions (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references public.learning_roadmaps(id) on delete cascade,
  skill_id uuid references public.skills_catalog(id) on delete set null,
  sequence_order int not null check (sequence_order > 0),
  title text not null,
  resource_url text,
  resource_type text not null default 'course',
  estimated_hours numeric(5,2) check (estimated_hours >= 0),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed', 'skipped')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (roadmap_id, sequence_order)
);

-- =========================================================
-- 3. DOCUMENT MANAGEMENT
-- =========================================================
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete set null,
  doc_type text not null check (
    doc_type in ('resume', 'transcript', 'id_proof', 'certificate', 'org_registration', 'submission_attachment', 'other')
  ),
  storage_bucket text not null default 'private-documents',
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size_bytes int not null check (file_size_bytes > 0),
  sha256_checksum text,
  is_private boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.student_certificates (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  title text not null,
  issuing_organization text not null,
  credential_id text,
  credential_url text,
  issued_date date,
  expiry_date date,
  document_id uuid references public.documents(id) on delete set null,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  version_number int not null check (version_number > 0),
  storage_path text not null,
  sha256_checksum text,
  file_size_bytes int not null check (file_size_bytes > 0),
  uploaded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (document_id, version_number)
);

create table if not exists public.document_verifications (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  check_type text not null check (check_type in ('formready_validity', 'conflict_check', 'authenticity')),
  status text not null check (status in ('pending', 'valid', 'conflict_detected', 'expired', 'rejected')),
  findings jsonb not null default '{}'::jsonb,
  checked_at timestamptz not null default now()
);

create table if not exists public.document_sharing_permissions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  granted_to_user_id uuid references public.profiles(id) on delete cascade,
  granted_to_org_id uuid references public.organizations(id) on delete cascade,
  purpose text not null,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (granted_to_user_id is not null or granted_to_org_id is not null)
);

create table if not exists public.privacy_review_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_id uuid references public.documents(id) on delete set null,
  draft_id uuid references public.smart_application_drafts(id) on delete set null,
  detected_pii_types text[] not null default '{}',
  redacted_count int not null default 0 check (redacted_count >= 0),
  action_taken text not null check (action_taken in ('warned', 'redacted', 'blocked')),
  reviewed_at timestamptz not null default now()
);

-- =========================================================
-- 4. SKILL VERIFICATION EXPANSION
-- =========================================================
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  skill_id uuid not null references public.skills_catalog(id) on delete restrict,
  title text not null,
  difficulty text not null check (difficulty in ('foundational', 'intermediate', 'expert')),
  duration_minutes int not null check (duration_minutes > 0),
  passing_score numeric(5,2) not null check (passing_score >= 0 and passing_score <= 100),
  requires_practical boolean not null default true,
  requires_viva boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assessment_questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  question_type text not null check (question_type in ('mcq', 'coding', 'short_answer', 'viva_seed')),
  prompt text not null,
  options jsonb,
  correct_answer jsonb not null,
  hidden_test_cases jsonb,
  max_points numeric(5,2) not null default 10 check (max_points > 0),
  created_at timestamptz not null default now()
);

alter table public.verification_sessions
  add column if not exists assessment_id uuid references public.assessments(id),
  add column if not exists score numeric(5,2),
  add column if not exists started_at timestamptz not null default now();

create table if not exists public.assessment_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.verification_sessions(id) on delete cascade,
  question_id uuid not null references public.assessment_questions(id) on delete restrict,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  submitted_answer jsonb not null,
  is_correct boolean,
  points_awarded numeric(5,2),
  submitted_at timestamptz not null default now(),
  unique (session_id, question_id)
);

create table if not exists public.practical_submissions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.verification_sessions(id) on delete cascade,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  language text not null,
  source_code text not null,
  test_summary jsonb not null default '{}'::jsonb,
  passed_cases int not null default 0 check (passed_cases >= 0),
  total_cases int not null default 0 check (total_cases >= 0),
  score numeric(5,2) check (score >= 0 and score <= 100),
  submitted_at timestamptz not null default now()
);

create table if not exists public.viva_responses (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.verification_sessions(id) on delete cascade,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  turn_number int not null check (turn_number > 0),
  ai_question text not null,
  student_response text not null,
  evaluation_score numeric(5,2) check (evaluation_score >= 0 and evaluation_score <= 100),
  evaluation_notes text,
  created_at timestamptz not null default now(),
  unique (session_id, turn_number)
);

create table if not exists public.proctoring_consents (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.verification_sessions(id) on delete cascade,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  mode text not null check (mode in ('camera_proctored', 'supervised_center')),
  consent_version text not null,
  accepted boolean not null,
  ip_hash text,
  consented_at timestamptz not null default now()
);

create table if not exists public.proctoring_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.verification_sessions(id) on delete cascade,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  event_type text not null check (
    event_type in ('tab_switch', 'window_blur', 'face_missing', 'multiple_faces', 'camera_disabled', 'supervisor_note')
  ),
  severity text not null default 'low' check (severity in ('low', 'medium', 'high')),
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

create table if not exists public.verification_review_requests (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.verification_sessions(id) on delete cascade,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  reason text not null,
  assigned_reviewer_id uuid references public.profiles(id),
  status text not null default 'pending' check (status in ('pending', 'in_review', 'approved', 'rejected')),
  decision_notes text,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.verification_appeals (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.verification_sessions(id) on delete cascade,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  appeal_reason text not null,
  supporting_document_id uuid references public.documents(id) on delete set null,
  status text not null default 'submitted' check (status in ('submitted', 'under_review', 'upheld', 'overturned')),
  reviewed_by uuid references public.profiles(id),
  resolution_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================
-- 5. SHARED OPPORTUNITY MODEL + SUBTYPES
-- =========================================================
alter table public.opportunities
  add column if not exists is_published boolean not null default false,
  add column if not exists external_apply_url text,
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.opportunity_government_jobs (
  opportunity_id uuid primary key references public.opportunities(id) on delete cascade,
  govt_level text not null check (govt_level in ('central', 'state')),
  department_name text not null,
  official_notification_no text not null,
  pay_level text,
  exam_pattern jsonb not null default '{}'::jsonb,
  age_min int check (age_min >= 14),
  age_max int check (age_max >= 14),
  vacancy_count int check (vacancy_count > 0)
);

create table if not exists public.opportunity_private_jobs (
  opportunity_id uuid primary key references public.opportunities(id) on delete cascade,
  employment_type text not null check (employment_type in ('full_time', 'contract', 'graduate_trainee')),
  experience_min_years numeric(4,1) not null default 0 check (experience_min_years >= 0),
  salary_min_inr numeric(12,2),
  salary_max_inr numeric(12,2),
  work_mode text not null check (work_mode in ('onsite', 'hybrid', 'remote'))
);

create table if not exists public.opportunity_internships (
  opportunity_id uuid primary key references public.opportunities(id) on delete cascade,
  duration_weeks int not null check (duration_weeks > 0),
  stipend_monthly_inr numeric(10,2) check (stipend_monthly_inr >= 0),
  ppo_available boolean not null default false,
  work_mode text not null check (work_mode in ('onsite', 'hybrid', 'remote'))
);

create table if not exists public.opportunity_scholarships (
  opportunity_id uuid primary key references public.opportunities(id) on delete cascade,
  provider_name text not null,
  award_amount_inr numeric(12,2) check (award_amount_inr >= 0),
  annual_family_income_cap_inr numeric(12,2),
  renewable boolean not null default false
);

create table if not exists public.opportunity_higher_education (
  opportunity_id uuid primary key references public.opportunities(id) on delete cascade,
  institution_name text not null,
  degree_level text not null,
  discipline text not null,
  entrance_exam text,
  country text not null default 'IN'
);

create table if not exists public.opportunity_competitions (
  opportunity_id uuid primary key references public.opportunities(id) on delete cascade,
  competition_format public.event_type not null,
  min_team_size int not null default 1 check (min_team_size >= 1),
  max_team_size int not null default 4 check (max_team_size >= min_team_size),
  prize_pool_inr numeric(12,2) check (prize_pool_inr >= 0),
  rounds_count int not null default 1 check (rounds_count >= 1),
  registration_fee_inr numeric(10,2) not null default 0 check (registration_fee_inr >= 0)
);

create table if not exists public.opportunity_eligibility (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null unique references public.opportunities(id) on delete cascade,
  min_cgpa numeric(4,2) check (min_cgpa >= 0 and min_cgpa <= 10),
  allowed_degrees text[] not null default '{}',
  allowed_graduation_years int[] not null default '{}',
  allowed_states text[] not null default '{}',
  other_criteria jsonb not null default '{}'::jsonb
);

create table if not exists public.opportunity_skills (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  skill_id uuid not null references public.skills_catalog(id) on delete restrict,
  is_mandatory boolean not null default true,
  min_proficiency text not null default 'intermediate'
    check (min_proficiency in ('beginner', 'intermediate', 'advanced', 'expert')),
  unique (opportunity_id, skill_id)
);

create table if not exists public.saved_opportunities (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (student_id, opportunity_id)
);

create table if not exists public.application_status_history (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  previous_status text,
  new_status text not null,
  changed_by uuid not null references public.profiles(id),
  notes text,
  changed_at timestamptz not null default now()
);

create table if not exists public.interview_schedules (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  scheduled_by uuid not null references public.profiles(id),
  round_name text not null,
  scheduled_start timestamptz not null,
  scheduled_end timestamptz not null,
  meeting_mode text not null check (meeting_mode in ('online', 'onsite')),
  meeting_link_or_venue text not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'rescheduled', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (scheduled_end > scheduled_start)
);

create table if not exists public.recruiter_feedback (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  reviewer_user_id uuid not null references public.profiles(id),
  rating int check (rating >= 1 and rating <= 5),
  strengths text,
  improvement_areas text,
  decision text not null check (decision in ('shortlist', 'hold', 'reject', 'offer')),
  shared_with_student boolean not null default false,
  created_at timestamptz not null default now()
);

-- =========================================================
-- 6. COMPETITION MANAGEMENT
-- =========================================================
create table if not exists public.competition_teams (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunity_competitions(opportunity_id) on delete cascade,
  team_name text not null,
  leader_student_id uuid not null references public.student_profiles(user_id) on delete restrict,
  invite_code text not null unique,
  created_at timestamptz not null default now(),
  unique (opportunity_id, team_name)
);

create table if not exists public.competition_team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.competition_teams(id) on delete cascade,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  role_in_team text not null default 'member' check (role_in_team in ('leader', 'member')),
  joined_at timestamptz not null default now(),
  unique (team_id, student_id)
);

create table if not exists public.competition_team_invitations (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.competition_teams(id) on delete cascade,
  invited_student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  invited_by_student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'expired')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (team_id, invited_student_id)
);

create table if not exists public.competition_registrations (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunity_competitions(opportunity_id) on delete cascade,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  team_id uuid references public.competition_teams(id) on delete set null,
  status text not null default 'registered' check (status in ('registered', 'checked_in', 'disqualified', 'withdrawn')),
  registered_at timestamptz not null default now(),
  unique (opportunity_id, student_id)
);

create table if not exists public.competition_rounds (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunity_competitions(opportunity_id) on delete cascade,
  round_number int not null check (round_number > 0),
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_elimination boolean not null default false,
  unique (opportunity_id, round_number),
  check (ends_at > starts_at)
);

create table if not exists public.competition_submissions (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.competition_rounds(id) on delete cascade,
  team_id uuid references public.competition_teams(id) on delete cascade,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  title text not null,
  summary text not null,
  artifact_url text,
  document_id uuid references public.documents(id) on delete set null,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.competition_judges (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunity_competitions(opportunity_id) on delete cascade,
  judge_user_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (opportunity_id, judge_user_id)
);

create table if not exists public.competition_evaluation_criteria (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.competition_rounds(id) on delete cascade,
  criterion_name text not null,
  max_score numeric(6,2) not null check (max_score > 0),
  weight numeric(4,2) not null default 1.0 check (weight > 0)
);

create table if not exists public.competition_scores (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.competition_submissions(id) on delete cascade,
  judge_id uuid not null references public.competition_judges(id) on delete cascade,
  criterion_id uuid not null references public.competition_evaluation_criteria(id) on delete cascade,
  score numeric(6,2) not null check (score >= 0),
  remarks text,
  scored_at timestamptz not null default now(),
  unique (submission_id, judge_id, criterion_id)
);

create table if not exists public.competition_results (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunity_competitions(opportunity_id) on delete cascade,
  team_id uuid references public.competition_teams(id) on delete set null,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  rank int not null check (rank > 0),
  final_score numeric(7,2) not null,
  award_title text,
  published_at timestamptz not null default now()
);

create table if not exists public.competition_certificates (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunity_competitions(opportunity_id) on delete cascade,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  team_id uuid references public.competition_teams(id) on delete set null,
  certificate_type text not null check (certificate_type in ('participation', 'finalist', 'winner')),
  qr_verification_hash text not null unique,
  issued_by uuid not null references public.profiles(id),
  issued_at timestamptz not null default now()
);

-- =========================================================
-- 7. MENTORSHIP
-- =========================================================
create table if not exists public.mentor_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  organization_name text,
  job_title text not null,
  years_experience int not null check (years_experience >= 0),
  bio text,
  linkedin_url text,
  max_active_mentees int not null default 5 check (max_active_mentees > 0),
  is_accepting_mentees boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.mentor_expertise (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.mentor_profiles(user_id) on delete cascade,
  skill_id uuid not null references public.skills_catalog(id) on delete restrict,
  proficiency_years int not null default 1 check (proficiency_years >= 0),
  unique (mentor_id, skill_id)
);

create table if not exists public.mentor_availability (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.mentor_profiles(user_id) on delete cascade,
  day_of_week int not null check (day_of_week >= 0 and day_of_week <= 6),
  start_time_utc time not null,
  end_time_utc time not null,
  is_active boolean not null default true,
  check (end_time_utc > start_time_utc)
);

create table if not exists public.mentorship_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  mentor_id uuid not null references public.mentor_profiles(user_id) on delete cascade,
  goal_summary text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create table if not exists public.mentorship_sessions (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.mentor_profiles(user_id) on delete cascade,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  request_id uuid references public.mentorship_requests(id) on delete set null,
  scheduled_start timestamptz not null,
  scheduled_end timestamptz not null,
  topic text not null,
  meeting_url text,
  status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled', 'no_show')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (scheduled_end > scheduled_start)
);

create table if not exists public.mentor_assignments (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.mentor_profiles(user_id) on delete cascade,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  title text not null,
  instructions text not null,
  due_date timestamptz,
  submission_text text,
  submission_document_id uuid references public.documents(id) on delete set null,
  status text not null default 'assigned' check (status in ('assigned', 'submitted', 'reviewed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.mentorship_feedback (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.mentorship_sessions(id) on delete cascade,
  given_by_user_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating >= 1 and rating <= 5),
  comments text,
  created_at timestamptz not null default now(),
  unique (session_id, given_by_user_id)
);

-- =========================================================
-- 8. GOVERNMENT INTELLIGENCE & TRAINING LOOP
-- =========================================================
create table if not exists public.regional_skill_statistics (
  id uuid primary key default gen_random_uuid(),
  state_code text not null,
  district_code text not null,
  skill_id uuid not null references public.skills_catalog(id) on delete restrict,
  cohort_period text not null,
  total_students_in_cell int not null check (total_students_in_cell >= 0),
  verified_student_count int not null check (verified_student_count >= 0),
  unassessed_student_count int not null check (unassessed_student_count >= 0),
  demonstrated_gap_student_count int not null check (demonstrated_gap_student_count >= 0),
  avg_readiness_score numeric(5,2),
  is_suppressed boolean not null default true,
  computed_at timestamptz not null default now(),
  unique (state_code, district_code, skill_id, cohort_period)
);

create table if not exists public.industry_skill_demand (
  id uuid primary key default gen_random_uuid(),
  state_code text not null,
  district_code text not null,
  skill_id uuid not null references public.skills_catalog(id) on delete restrict,
  demand_period text not null,
  open_opportunity_count int not null default 0 check (open_opportunity_count >= 0),
  mandatory_role_count int not null default 0 check (mandatory_role_count >= 0),
  avg_salary_lpa numeric(6,2),
  computed_at timestamptz not null default now(),
  unique (state_code, district_code, skill_id, demand_period)
);

create table if not exists public.regional_skill_gaps (
  id uuid primary key default gen_random_uuid(),
  state_code text not null,
  district_code text not null,
  skill_id uuid not null references public.skills_catalog(id) on delete restrict,
  demand_count int not null default 0 check (demand_count >= 0),
  verified_supply_count int not null default 0 check (verified_supply_count >= 0),
  demonstrated_gap_count int not null default 0 check (demonstrated_gap_count >= 0),
  unassessed_count int not null default 0 check (unassessed_count >= 0),
  gap_severity_score numeric(5,2) not null default 0 check (gap_severity_score >= 0 and gap_severity_score <= 100),
  is_suppressed boolean not null default true,
  computed_at timestamptz not null default now(),
  unique (state_code, district_code, skill_id)
);

create table if not exists public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.ai_generated_courses(id) on delete cascade,
  module_order int not null check (module_order > 0),
  title text not null,
  language_code text not null default 'en',
  learning_objectives text[] not null default '{}',
  content_summary text not null,
  duration_hours numeric(5,2) check (duration_hours >= 0),
  created_at timestamptz not null default now(),
  unique (course_id, module_order)
);

create table if not exists public.government_approval_records (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.regional_training_programs(id) on delete cascade,
  reviewer_user_id uuid not null references public.profiles(id),
  from_status text not null,
  to_status text not null,
  decision_notes text,
  decided_at timestamptz not null default now()
);

create table if not exists public.training_centers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  state_code text not null,
  district_code text not null,
  center_name text not null,
  address text not null,
  max_capacity int not null check (max_capacity > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.training_enrollments (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.regional_training_programs(id) on delete restrict,
  center_id uuid references public.training_centers(id) on delete set null,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  status text not null default 'enrolled' check (status in ('enrolled', 'in_progress', 'completed', 'dropped')),
  enrolled_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (program_id, student_id)
);

create table if not exists public.program_completions (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null unique references public.training_enrollments(id) on delete cascade,
  pre_score numeric(5,2) check (pre_score >= 0 and pre_score <= 100),
  post_score numeric(5,2) check (post_score >= 0 and post_score <= 100),
  attendance_pct numeric(5,2) check (attendance_pct >= 0 and attendance_pct <= 100),
  certificate_document_id uuid references public.documents(id) on delete set null,
  completed_at timestamptz not null default now()
);

create table if not exists public.employment_outcomes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  enrollment_id uuid references public.training_enrollments(id) on delete set null,
  opportunity_id uuid references public.opportunities(id) on delete set null,
  outcome_type text not null check (outcome_type in ('placed', 'internship', 'apprenticeship', 'higher_studies', 'self_employed')),
  state_code text not null,
  district_code text not null,
  recorded_at timestamptz not null default now()
);

-- =========================================================
-- 9. PLATFORM MANAGEMENT
-- =========================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category text not null,
  title text not null,
  body text not null,
  action_url text,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('opportunity', 'organization', 'user', 'verification', 'competition')),
  target_id uuid not null,
  reason_code text not null,
  description text not null,
  status text not null default 'open' check (status in ('open', 'under_review', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.fraud_review_records (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.reports(id) on delete set null,
  opportunity_id uuid references public.opportunities(id) on delete set null,
  reviewer_user_id uuid not null references public.profiles(id),
  risk_score numeric(5,2) not null check (risk_score >= 0 and risk_score <= 100),
  decision text not null check (decision in ('safe', 'warning_issued', 'suspended', 'removed')),
  notes text,
  reviewed_at timestamptz not null default now()
);

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  complainant_user_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null,
  category text not null,
  description text not null,
  status text not null default 'open' check (status in ('open', 'investigating', 'resolved', 'closed')),
  assigned_admin_id uuid references public.profiles(id),
  resolution_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_type text not null,
  entity_type text not null,
  entity_id uuid,
  summary text not null,
  created_at timestamptz not null default now()
);

-- =========================================================
-- 10. INDEXES & UPDATED_AT TRIGGERS
-- =========================================================
create index if not exists idx_profiles_role_state on public.profiles (role, state_code, district_code);
create index if not exists idx_student_skills_student on public.student_skills (student_id, is_verified);
create index if not exists idx_skill_gap_student_status on public.skill_gap_records (student_id, gap_status);
create index if not exists idx_opportunities_cat_region on public.opportunities (category, location_state, location_district) where is_published = true;
create index if not exists idx_opportunities_skills_gin on public.opportunities using gin (required_skills);
create index if not exists idx_applications_student_status on public.applications (student_id, status);
create index if not exists idx_notifications_user_unread on public.notifications (user_id, created_at desc) where is_read = false;
create index if not exists idx_regional_stats_region on public.regional_skill_statistics (state_code, district_code, skill_id);
create index if not exists idx_audit_logs_actor_time on public.audit_logs (actor_user_id, created_at desc);

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles', 'organizations', 'organization_members', 'verification_requests',
    'government_jurisdictions', 'user_preferences', 'student_profiles',
    'student_education', 'student_experiences', 'student_skills', 'student_certificates',
    'student_projects', 'student_achievements', 'student_career_goals',
    'learning_roadmaps', 'learning_missions', 'documents', 'assessments',
    'verification_review_requests', 'verification_appeals', 'opportunities',
    'smart_application_drafts', 'applications', 'interview_schedules',
    'competition_submissions', 'mentor_profiles', 'mentorship_sessions',
    'mentor_assignments', 'training_enrollments', 'reports', 'complaints'
  ]
  loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I;', tbl, tbl);
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at();',
      tbl, tbl
    );
  end loop;
end;
$$;


-- STEP 3: 0003_security_rls_and_grants.sql
-- YUVA BHARATH — Phase 2A Migration 0003
-- Comprehensive Row Level Security (Default-Deny), Least-Privilege Grants,
-- Anti-Privilege-Escalation Triggers & Cross-Tenant Isolation

-- =========================================================
-- 1. SECURITY HELPER FUNCTIONS (HARDENED SEARCH_PATH)
-- =========================================================
create or replace function public.is_service_role()
returns boolean
language sql
stable
as $$
  select coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role'
      or current_user = 'service_role';
$$;

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid()
    and p.is_active = true;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
      and p.verification_status = 'verified'
      and p.is_active = true
  );
$$;

create or replace function public.is_verified_role(target_role public.user_role)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = target_role
      and p.verification_status = 'verified'
      and p.is_active = true
  );
$$;

create or replace function public.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.organization_members om
    where om.organization_id = target_org_id
      and om.user_id = auth.uid()
      and om.status = 'active'
  );
$$;

create or replace function public.is_verified_org_member(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.organization_members om
    join public.organizations o on o.id = om.organization_id
    join public.profiles p on p.id = om.user_id
    where om.organization_id = target_org_id
      and om.user_id = auth.uid()
      and om.status = 'active'
      and o.verification_status = 'verified'
      and o.deleted_at is null
      and p.verification_status = 'verified'
      and p.is_active = true
  );
$$;

-- =========================================================
-- 2. ANTI-PRIVILEGE-ESCALATION TRIGGERS
-- =========================================================
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if public.is_service_role() or public.is_admin() then
    return new;
  end if;

  if new.role is distinct from old.role then
    raise exception 'Direct role escalation is forbidden';
  end if;
  if new.verification_status is distinct from old.verification_status then
    raise exception 'Direct verification_status modification is forbidden';
  end if;
  if new.is_active is distinct from old.is_active then
    raise exception 'Direct account activation modification is forbidden';
  end if;
  if new.suspended_reason is distinct from old.suspended_reason then
    raise exception 'Direct suspension field modification is forbidden';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_anti_escalation on public.profiles;
create trigger trg_profiles_anti_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

create or replace function public.prevent_student_self_verification()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if public.is_service_role() or public.is_admin() then
    return new;
  end if;

  if new.is_verified = true or new.verified_badge_id is not null or new.source = 'verified_assessment' then
    raise exception 'Students cannot self-assign verified skills or badges';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_student_skills_no_self_verify on public.student_skills;
create trigger trg_student_skills_no_self_verify
  before insert or update on public.student_skills
  for each row execute function public.prevent_student_self_verification();

-- =========================================================
-- 3. ENABLE RLS ON EVERY TABLE IN PUBLIC SCHEMA
-- =========================================================
do $$
declare
  rec record;
begin
  for rec in
    select tablename
    from pg_tables
    where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security;', rec.tablename);
  end loop;
end;
$$;

-- =========================================================
-- 4. DEFAULT-DENY GRANTS + LEAST-PRIVILEGE GRANTS
-- =========================================================
revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;

-- Public read-only reference & approved discovery tables
grant select on public.states_districts, public.skills_catalog to anon, authenticated;
grant select on public.opportunities,
  public.opportunity_government_jobs,
  public.opportunity_private_jobs,
  public.opportunity_internships,
  public.opportunity_scholarships,
  public.opportunity_higher_education,
  public.opportunity_competitions,
  public.opportunity_eligibility,
  public.opportunity_skills,
  public.competition_rounds,
  public.competition_evaluation_criteria,
  public.competition_results
  to anon, authenticated;

-- Authenticated baseline table grants (enforced row-by-row via RLS)
grant select, insert, update on public.profiles, public.user_preferences, public.student_profiles to authenticated;
grant select, insert on public.user_consents, public.verification_requests to authenticated;
grant select, insert, update, delete on
  public.student_education,
  public.student_experiences,
  public.student_skills,
  public.student_certificates,
  public.student_projects,
  public.student_achievements,
  public.student_career_goals,
  public.resumes,
  public.documents,
  public.document_sharing_permissions,
  public.saved_opportunities,
  public.smart_application_drafts,
  public.learning_roadmaps,
  public.learning_missions
  to authenticated;

grant select on
  public.digital_twins,
  public.digital_twin_snapshots,
  public.career_readiness_assessments,
  public.skill_gap_records,
  public.document_versions,
  public.document_verifications,
  public.privacy_review_records,
  public.assessments,
  public.skill_badges,
  public.role_assignments,
  public.audit_logs,
  public.activity_history,
  public.application_status_history,
  public.interview_schedules,
  public.recruiter_feedback,
  public.verification_review_requests,
  public.regional_training_programs,
  public.ai_generated_courses,
  public.course_modules,
  public.government_approval_records,
  public.training_centers,
  public.program_completions,
  public.fraud_review_records
  to authenticated;

grant select, insert, update on
  public.organizations,
  public.organization_members,
  public.verification_sessions,
  public.assessment_answers,
  public.practical_submissions,
  public.viva_responses,
  public.proctoring_consents,
  public.verification_appeals,
  public.opportunities,
  public.opportunity_government_jobs,
  public.opportunity_private_jobs,
  public.opportunity_internships,
  public.opportunity_scholarships,
  public.opportunity_higher_education,
  public.opportunity_competitions,
  public.opportunity_eligibility,
  public.opportunity_skills,
  public.applications,
  public.competition_teams,
  public.competition_team_members,
  public.competition_team_invitations,
  public.competition_registrations,
  public.competition_rounds,
  public.competition_submissions,
  public.competition_judges,
  public.competition_evaluation_criteria,
  public.competition_scores,
  public.mentor_profiles,
  public.mentor_expertise,
  public.mentor_availability,
  public.mentorship_requests,
  public.mentorship_sessions,
  public.mentor_assignments,
  public.mentorship_feedback,
  public.training_enrollments,
  public.notifications,
  public.reports,
  public.complaints
  to authenticated;

grant select, insert on public.proctoring_events to authenticated;
grant select on public.government_jurisdictions to authenticated;

-- Explicitly revoke direct access to answer keys and raw regional/employment PII-linked tables from anon & authenticated
revoke all on public.assessment_questions from public, anon, authenticated;
revoke all on public.regional_skill_statistics, public.industry_skill_demand, public.regional_skill_gaps, public.employment_outcomes from public, anon, authenticated;

-- =========================================================
-- 5. LEAST-PRIVILEGE RLS POLICIES
-- =========================================================

-- Reference catalogs (public read, admin write)
create policy p_states_read on public.states_districts for select using (true);
create policy p_skills_read on public.skills_catalog for select using (true);
create policy p_skills_admin_write on public.skills_catalog for all using (public.is_admin()) with check (public.is_admin());

-- Profiles (own read/update only; anti-escalation trigger blocks role/status changes)
create policy p_profiles_select on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy p_profiles_insert_own on public.profiles
  for insert with check (id = auth.uid() and role = 'student' and verification_status = 'pending');
create policy p_profiles_update_own on public.profiles
  for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

create policy p_role_assignments_select on public.role_assignments
  for select using (user_id = auth.uid() or public.is_admin());
create policy p_role_assignments_admin on public.role_assignments
  for all using (public.is_admin()) with check (public.is_admin());

create policy p_user_consents_own on public.user_consents
  for all using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid());

create policy p_user_prefs_own on public.user_preferences
  for all using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy p_verification_requests_select on public.verification_requests
  for select using (applicant_user_id = auth.uid() or public.is_admin());
create policy p_verification_requests_insert on public.verification_requests
  for insert with check (applicant_user_id = auth.uid() and status = 'pending');
create policy p_verification_requests_admin on public.verification_requests
  for update using (public.is_admin()) with check (public.is_admin());

create policy p_gov_jurisdictions_select on public.government_jurisdictions
  for select using (user_id = auth.uid() or public.is_admin());
create policy p_gov_jurisdictions_admin on public.government_jurisdictions
  for all using (public.is_admin()) with check (public.is_admin());

create policy p_audit_logs_admin_read on public.audit_logs
  for select using (public.is_admin());

-- Organizations & Memberships (cross-org isolation)
create policy p_orgs_select on public.organizations
  for select using (
    (verification_status = 'verified' and deleted_at is null)
    or public.is_org_member(id)
    or public.is_admin()
  );
create policy p_orgs_insert on public.organizations
  for insert with check (auth.uid() is not null and verification_status = 'under_review');
create policy p_orgs_update on public.organizations
  for update using (public.is_org_member(id) or public.is_admin())
  with check (
    public.is_admin()
    or (public.is_org_member(id) and verification_status <> 'verified')
  );

create policy p_org_members_select on public.organization_members
  for select using (user_id = auth.uid() or public.is_org_member(organization_id) or public.is_admin());
create policy p_org_members_admin on public.organization_members
  for all using (public.is_admin()) with check (public.is_admin());

-- Student Profile & Empowerment Tables (strict owner isolation; NO government read!)
create policy p_student_profiles_own on public.student_profiles
  for all using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy p_student_education_own on public.student_education
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid());

create policy p_student_experiences_own on public.student_experiences
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid());

create policy p_student_skills_select on public.student_skills
  for select using (student_id = auth.uid() or public.is_admin());
create policy p_student_skills_write on public.student_skills
  for all using (student_id = auth.uid() or public.is_admin())
  with check (
    public.is_admin()
    or (student_id = auth.uid() and is_verified = false and verified_badge_id is null and source in ('self_claimed', 'resume_parsed'))
  );

create policy p_student_certificates_own on public.student_certificates
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid() and is_verified = false);

create policy p_student_projects_own on public.student_projects
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid());

create policy p_student_achievements_own on public.student_achievements
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid());

create policy p_student_goals_own on public.student_career_goals
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid());

-- Digital Twin, Readiness & Skill Gaps (student read-only; backend service_role writes)
create policy p_digital_twins_select on public.digital_twins
  for select using (student_id = auth.uid() or public.is_admin());
create policy p_digital_twin_snapshots_select on public.digital_twin_snapshots
  for select using (student_id = auth.uid() or public.is_admin());
create policy p_readiness_select on public.career_readiness_assessments
  for select using (student_id = auth.uid() or public.is_admin());
create policy p_skill_gaps_select on public.skill_gap_records
  for select using (student_id = auth.uid() or public.is_admin());

create policy p_roadmaps_own on public.learning_roadmaps
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid());
create policy p_missions_own on public.learning_missions
  for all using (
    exists (
      select 1 from public.learning_roadmaps lr
      where lr.id = roadmap_id and (lr.student_id = auth.uid() or public.is_admin())
    )
  )
  with check (
    exists (
      select 1 from public.learning_roadmaps lr
      where lr.id = roadmap_id and lr.student_id = auth.uid()
    )
  );

-- Private Documents & Resumes (owner + explicit unexpired non-revoked sharing grant only)
create policy p_resumes_own on public.resumes
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid());

create policy p_documents_access on public.documents
  for select using (
    owner_user_id = auth.uid()
    or public.is_admin()
    or (organization_id is not null and public.is_org_member(organization_id))
    or exists (
      select 1 from public.document_sharing_permissions dsp
      where dsp.revoked_at is null
        and (dsp.expires_at is null or dsp.expires_at > now())
        and (
          dsp.granted_to_user_id = auth.uid()
          or (dsp.granted_to_org_id is not null and public.is_org_member(dsp.granted_to_org_id))
        )
        and dsp.document_id = documents.id
    )
  );
create policy p_documents_write_own on public.documents
  for all using (owner_user_id = auth.uid() or public.is_admin())
  with check (owner_user_id = auth.uid());

create policy p_doc_versions_select on public.document_versions
  for select using (
    exists (select 1 from public.documents d where d.id = document_id and (d.owner_user_id = auth.uid() or public.is_admin()))
  );
create policy p_doc_verifications_select on public.document_verifications
  for select using (
    exists (select 1 from public.documents d where d.id = document_id and (d.owner_user_id = auth.uid() or public.is_admin()))
  );
create policy p_doc_sharing_select on public.document_sharing_permissions
  for select using (
    owner_user_id = auth.uid()
    or public.is_admin()
    or granted_to_user_id = auth.uid()
    or (granted_to_org_id is not null and public.is_org_member(granted_to_org_id))
  );
create policy p_doc_sharing_insert on public.document_sharing_permissions
  for insert with check (owner_user_id = auth.uid() or public.is_admin());
create policy p_doc_sharing_update on public.document_sharing_permissions
  for update using (owner_user_id = auth.uid() or public.is_admin())
  with check (owner_user_id = auth.uid() or public.is_admin());
create policy p_doc_sharing_delete on public.document_sharing_permissions
  for delete using (owner_user_id = auth.uid() or public.is_admin());
create policy p_privacy_reviews_own on public.privacy_review_records
  for select using (user_id = auth.uid() or public.is_admin());

-- Skill Verification & Badges (anti-cheating: assessment_questions has NO policy = deny all except service_role)
create policy p_assessments_read on public.assessments
  for select using (is_active = true or public.is_admin());

create policy p_verif_sessions_own on public.verification_sessions
  for select using (
    student_id = auth.uid()
    or public.is_admin()
    or (status = 'flagged_for_review' and public.is_verified_role('mentor'))
  );
create policy p_verif_sessions_insert on public.verification_sessions
  for insert with check (student_id = auth.uid() and status = 'in_progress' and score is null and risk_score = 0);

create policy p_assessment_answers_own on public.assessment_answers
  for select using (student_id = auth.uid() or public.is_admin());
create policy p_assessment_answers_insert on public.assessment_answers
  for insert with check (student_id = auth.uid() and is_correct is null and points_awarded is null);

create policy p_practical_sub_own on public.practical_submissions
  for select using (student_id = auth.uid() or public.is_admin());
create policy p_practical_sub_insert on public.practical_submissions
  for insert with check (student_id = auth.uid() and score is null);

create policy p_viva_own on public.viva_responses
  for select using (student_id = auth.uid() or public.is_admin());
create policy p_viva_insert on public.viva_responses
  for insert with check (student_id = auth.uid() and evaluation_score is null);

create policy p_proctor_consent_own on public.proctoring_consents
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid());

create policy p_proctor_events_select on public.proctoring_events
  for select using (student_id = auth.uid() or public.is_admin());
create policy p_proctor_events_insert on public.proctoring_events
  for insert with check (student_id = auth.uid());

create policy p_verif_reviews_access on public.verification_review_requests
  for select using (
    student_id = auth.uid()
    or assigned_reviewer_id = auth.uid()
    or public.is_admin()
  );

create policy p_skill_badges_own on public.skill_badges
  for select using (student_id = auth.uid() or public.is_admin());

create policy p_verif_appeals_own on public.verification_appeals
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid() and status = 'submitted');

-- Public sanitized question loader RPC (omits correct_answer & hidden_test_cases)
create or replace function public.get_assessment_questions_for_session(p_session_id uuid)
returns table (
  question_id uuid,
  question_type text,
  prompt text,
  options jsonb,
  max_points numeric
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_assessment_id uuid;
begin
  select vs.assessment_id
  into v_assessment_id
  from public.verification_sessions vs
  where vs.id = p_session_id
    and vs.student_id = auth.uid()
    and vs.status = 'in_progress';

  if v_assessment_id is null then
    raise exception 'Active verification session not found for current user';
  end if;

  return query
  select aq.id, aq.question_type, aq.prompt, aq.options, aq.max_points
  from public.assessment_questions aq
  where aq.assessment_id = v_assessment_id;
end;
$$;

revoke all on function public.get_assessment_questions_for_session(uuid) from public, anon;
grant execute on function public.get_assessment_questions_for_session(uuid) to authenticated;

-- Public QR Credential Verification RPC (returns non-PII verification status only)
create or replace function public.verify_qr_credential(p_qr_hash text)
returns table (
  credential_kind text,
  title text,
  badge_level text,
  issued_at timestamptz,
  is_valid boolean
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    'skill_badge'::text as credential_kind,
    sc.name as title,
    sb.badge_level,
    sb.issued_at,
    (sb.revoked_at is null and (sb.expires_at is null or sb.expires_at > now())) as is_valid
  from public.skill_badges sb
  join public.skills_catalog sc on sc.id = sb.skill_id
  where sb.qr_verification_hash = p_qr_hash
  union all
  select
    'competition_certificate'::text as credential_kind,
    o.title,
    cc.certificate_type as badge_level,
    cc.issued_at,
    true as is_valid
  from public.competition_certificates cc
  join public.opportunities o on o.id = cc.opportunity_id
  where cc.qr_verification_hash = p_qr_hash;
$$;

revoke all on function public.verify_qr_credential(text) from public;
grant execute on function public.verify_qr_credential(text) to anon, authenticated;

-- Opportunities & Subtypes (Public reads approved+published; Verified org members manage own org's postings)
create policy p_opps_select on public.opportunities
  for select using (
    (moderation_status = 'approved' and is_published = true)
    or (posted_by_org_id is not null and public.is_org_member(posted_by_org_id))
    or posted_by_user_id = auth.uid()
    or public.is_admin()
  );
create policy p_opps_insert on public.opportunities
  for insert with check (
    public.is_admin()
    or (
      posted_by_user_id = auth.uid()
      and posted_by_org_id is not null
      and public.is_verified_org_member(posted_by_org_id)
      and moderation_status = 'pending'
    )
  );
create policy p_opps_update on public.opportunities
  for update using (
    public.is_admin()
    or (posted_by_org_id is not null and public.is_verified_org_member(posted_by_org_id))
  );

do $$
declare
  subtbl text;
begin
  foreach subtbl in array array[
    'opportunity_government_jobs',
    'opportunity_private_jobs',
    'opportunity_internships',
    'opportunity_scholarships',
    'opportunity_higher_education',
    'opportunity_competitions',
    'opportunity_eligibility',
    'opportunity_skills'
  ]
  loop
    execute format(
      'create policy %I on public.%I for select using (exists (select 1 from public.opportunities o where o.id = opportunity_id and ((o.moderation_status = ''approved'' and o.is_published = true) or (o.posted_by_org_id is not null and public.is_org_member(o.posted_by_org_id)) or public.is_admin())));',
      'p_' || subtbl || '_select', subtbl
    );
    execute format(
      'create policy %I on public.%I for all using (exists (select 1 from public.opportunities o where o.id = opportunity_id and ((o.posted_by_org_id is not null and public.is_verified_org_member(o.posted_by_org_id)) or public.is_admin()))) with check (exists (select 1 from public.opportunities o where o.id = opportunity_id and ((o.posted_by_org_id is not null and public.is_verified_org_member(o.posted_by_org_id)) or public.is_admin())));',
      'p_' || subtbl || '_write', subtbl
    );
  end loop;
end;
$$;

-- Applications, Drafts, Interviews & Feedback (Student owns own; Posting org sees applications to own org's postings)
create policy p_saved_opps_own on public.saved_opportunities
  for all using (student_id = auth.uid()) with check (student_id = auth.uid());

create policy p_smart_drafts_own on public.smart_application_drafts
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid());

create policy p_applications_select on public.applications
  for select using (
    student_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.opportunities o
      where o.id = opportunity_id and o.posted_by_org_id is not null and public.is_org_member(o.posted_by_org_id)
    )
  );
create policy p_applications_insert_student on public.applications
  for insert with check (student_id = auth.uid() and status = 'submitted');
create policy p_applications_update on public.applications
  for update using (
    student_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.opportunities o
      where o.id = opportunity_id and o.posted_by_org_id is not null and public.is_verified_org_member(o.posted_by_org_id)
    )
  );

create policy p_app_history_select on public.application_status_history
  for select using (
    exists (
      select 1 from public.applications a
      where a.id = application_id and (a.student_id = auth.uid() or public.is_admin())
    )
  );

create policy p_interviews_select on public.interview_schedules
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.applications a
      join public.opportunities o on o.id = a.opportunity_id
      where a.id = application_id
        and (a.student_id = auth.uid() or (o.posted_by_org_id is not null and public.is_org_member(o.posted_by_org_id)))
    )
  );

create policy p_recruiter_feedback_select on public.recruiter_feedback
  for select using (
    reviewer_user_id = auth.uid()
    or public.is_admin()
    or (
      shared_with_student = true
      and exists (select 1 from public.applications a where a.id = application_id and a.student_id = auth.uid())
    )
  );

-- Competitions
create policy p_comp_teams_access on public.competition_teams
  for all using (
    leader_student_id = auth.uid()
    or exists (select 1 from public.competition_team_members ctm where ctm.team_id = competition_teams.id and ctm.student_id = auth.uid())
    or public.is_admin()
  )
  with check (leader_student_id = auth.uid());

create policy p_comp_team_members_access on public.competition_team_members
  for select using (
    student_id = auth.uid()
    or exists (select 1 from public.competition_teams ct where ct.id = team_id and ct.leader_student_id = auth.uid())
    or public.is_admin()
  );

create policy p_comp_invites_access on public.competition_team_invitations
  for all using (invited_student_id = auth.uid() or invited_by_student_id = auth.uid() or public.is_admin())
  with check (invited_by_student_id = auth.uid() or invited_student_id = auth.uid());

create policy p_comp_registrations_own on public.competition_registrations
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid());

create policy p_comp_rounds_read on public.competition_rounds for select using (true);
create policy p_comp_criteria_read on public.competition_evaluation_criteria for select using (true);
create policy p_comp_results_read on public.competition_results for select using (true);

create policy p_comp_submissions_access on public.competition_submissions
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid());

create policy p_comp_judges_select on public.competition_judges
  for select using (judge_user_id = auth.uid() or public.is_admin());

create policy p_comp_scores_access on public.competition_scores
  for select using (
    public.is_admin()
    or exists (select 1 from public.competition_judges cj where cj.id = judge_id and cj.judge_user_id = auth.uid())
  );

create policy p_comp_certs_own on public.competition_certificates
  for select using (student_id = auth.uid() or public.is_admin());

-- Mentorship
create policy p_mentor_profiles_read on public.mentor_profiles
  for select using (true);
create policy p_mentor_profiles_own on public.mentor_profiles
  for all using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid());

create policy p_mentor_expertise_read on public.mentor_expertise for select using (true);
create policy p_mentor_expertise_own on public.mentor_expertise
  for all using (mentor_id = auth.uid() or public.is_admin()) with check (mentor_id = auth.uid());

create policy p_mentor_avail_read on public.mentor_availability for select using (true);
create policy p_mentor_avail_own on public.mentor_availability
  for all using (mentor_id = auth.uid() or public.is_admin()) with check (mentor_id = auth.uid());

create policy p_mentorship_req_access on public.mentorship_requests
  for all using (student_id = auth.uid() or mentor_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid() or mentor_id = auth.uid());

create policy p_mentorship_sessions_access on public.mentorship_sessions
  for all using (student_id = auth.uid() or mentor_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid() or mentor_id = auth.uid());

create policy p_mentor_assignments_access on public.mentor_assignments
  for all using (student_id = auth.uid() or mentor_id = auth.uid() or public.is_admin())
  with check (mentor_id = auth.uid() or student_id = auth.uid());

create policy p_mentorship_feedback_access on public.mentorship_feedback
  for all using (given_by_user_id = auth.uid() or public.is_admin())
  with check (given_by_user_id = auth.uid());

-- Government Programs, Courses, Centers & Enrollments
create policy p_reg_programs_access on public.regional_training_programs
  for select using (
    approval_status in ('state_approved', 'active', 'completed')
    or public.is_admin()
    or exists (
      select 1 from public.government_jurisdictions gj
      where gj.user_id = auth.uid()
        and gj.is_active = true
        and (gj.level = 'central' or (gj.state_code = regional_training_programs.state_code and (gj.district_code is null or gj.district_code = regional_training_programs.district_code)))
    )
  );

create policy p_ai_courses_access on public.ai_generated_courses
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.regional_training_programs rtp
      where rtp.id = program_id
        and (
          rtp.approval_status in ('state_approved', 'active', 'completed')
          or exists (
            select 1 from public.government_jurisdictions gj
            where gj.user_id = auth.uid()
              and gj.is_active = true
              and (gj.level = 'central' or (gj.state_code = rtp.state_code and (gj.district_code is null or gj.district_code = rtp.district_code)))
          )
        )
    )
  );

create policy p_course_modules_access on public.course_modules
  for select using (
    exists (select 1 from public.ai_generated_courses c where c.id = course_id)
  );

create policy p_gov_approvals_access on public.government_approval_records
  for select using (public.is_admin() or public.is_verified_role('government'));

create policy p_training_centers_read on public.training_centers
  for select using (is_active = true or public.is_org_member(organization_id) or public.is_admin());

create policy p_training_enrollments_own on public.training_enrollments
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid());

create policy p_program_completions_own on public.program_completions
  for select using (
    public.is_admin()
    or exists (select 1 from public.training_enrollments te where te.id = enrollment_id and te.student_id = auth.uid())
  );

-- Platform Management
create policy p_notifications_own on public.notifications
  for all using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy p_reports_access on public.reports
  for select using (reporter_user_id = auth.uid() or public.is_admin());
create policy p_reports_insert on public.reports
  for insert with check (reporter_user_id = auth.uid() and status = 'open');

create policy p_fraud_reviews_admin on public.fraud_review_records
  for all using (public.is_admin()) with check (public.is_admin());

create policy p_complaints_access on public.complaints
  for select using (complainant_user_id = auth.uid() or public.is_admin());
create policy p_complaints_insert on public.complaints
  for insert with check (complainant_user_id = auth.uid() and status = 'open');

create policy p_activity_history_own on public.activity_history
  for select using (user_id = auth.uid() or public.is_admin());

-- =========================================================
-- 6. VERIFY EVERY BASE TABLE IN PUBLIC HAS RLS ENABLED
-- =========================================================
do $$
declare
  unprotected_count int;
begin
  select count(*) into unprotected_count
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'r'
    and not c.relrowsecurity;

  if unprotected_count > 0 then
    raise exception 'Security check failed: % public tables lack RLS', unprotected_count;
  end if;
end;
$$;


-- STEP 4: 0004_government_privacy_analytics.sql
-- YUVA BHARATH — Phase 2A Migration 0004
-- Hardened Government Regional Analytics & Zero-PII Privacy Firewall
-- Enforces k-anonymity (n >= 10), complementary-set differencing suppression,
-- non-null skill grouping, and distinction between unassessed vs demonstrated gaps.

-- =========================================================
-- 1. REPLACE PHASE 1 VIEW WITH SECURED INVOKER VIEW
-- =========================================================
drop view if exists public.v_regional_skill_summary;

create view public.v_regional_skill_summary
with (security_invoker = true) as
select
  p.state_code,
  p.district_code,
  sb.skill_id,
  count(distinct p.id) as student_count,
  count(distinct sb.id) as verified_badge_count,
  round(avg(dt.readiness_score), 2) as avg_readiness_score
from public.profiles p
join public.student_profiles sp on sp.user_id = p.id
join public.skill_badges sb on sb.student_id = sp.user_id and sb.revoked_at is null
left join public.digital_twins dt on dt.student_id = sp.user_id
where p.role = 'student'
  and p.state_code is not null
  and p.district_code is not null
  and sb.skill_id is not null
group by p.state_code, p.district_code, sb.skill_id
having count(distinct p.id) >= 10;

revoke all on public.v_regional_skill_summary from public, anon, authenticated;

-- =========================================================
-- 2. JURISDICTION-ENFORCED K-ANONYMOUS GOVERNMENT SKILL GAP RPC
-- =========================================================
create or replace function public.get_government_regional_skill_gaps(
  p_state_code text default null,
  p_district_code text default null
)
returns table (
  state_code text,
  district_code text,
  skill_id uuid,
  skill_name text,
  total_students bigint,
  verified_students bigint,
  demonstrated_gap_students bigint,
  unassessed_students bigint,
  avg_readiness_score numeric,
  open_demand_count bigint
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_is_admin boolean;
  v_level text;
  v_gov_state text;
  v_gov_district text;
  v_eff_state text;
  v_eff_district text;
begin
  v_is_admin := public.is_admin();

  if not v_is_admin then
    select gj.level, gj.state_code, gj.district_code
    into v_level, v_gov_state, v_gov_district
    from public.government_jurisdictions gj
    join public.profiles p on p.id = gj.user_id
    where gj.user_id = auth.uid()
      and gj.is_active = true
      and p.role = 'government'
      and p.verification_status = 'verified'
      and p.is_active = true;

    if v_level is null then
      raise exception 'Access denied: authorized government jurisdiction required';
    end if;

    if v_level = 'state' then
      if p_state_code is not null and p_state_code <> v_gov_state then
        raise exception 'Jurisdiction violation: state access restricted to %', v_gov_state;
      end if;
      v_eff_state := v_gov_state;
      v_eff_district := p_district_code;
    elsif v_level = 'district' then
      if p_state_code is not null and p_state_code <> v_gov_state then
        raise exception 'Jurisdiction violation: state access restricted to %', v_gov_state;
      end if;
      if p_district_code is not null and p_district_code <> v_gov_district then
        raise exception 'Jurisdiction violation: district access restricted to %', v_gov_district;
      end if;
      v_eff_state := v_gov_state;
      v_eff_district := v_gov_district;
    else
      v_eff_state := p_state_code;
      v_eff_district := p_district_code;
    end if;
  else
    v_eff_state := p_state_code;
    v_eff_district := p_district_code;
  end if;

  return query
  with district_totals as (
    select
      p.state_code,
      p.district_code,
      count(distinct sp.user_id) as district_student_total
    from public.profiles p
    join public.student_profiles sp on sp.user_id = p.id
    where p.role = 'student'
      and p.is_active = true
      and p.state_code is not null
      and p.district_code is not null
      and (v_eff_state is null or p.state_code = v_eff_state)
      and (v_eff_district is null or p.district_code = v_eff_district)
    group by p.state_code, p.district_code
    having count(distinct sp.user_id) >= 10
  ),
  student_skill_matrix as (
    select
      p.state_code,
      p.district_code,
      sc.id as skill_id,
      sc.name as skill_name,
      sp.user_id as student_id,
      dt.readiness_score,
      exists (
        select 1 from public.skill_badges sb
        where sb.student_id = sp.user_id
          and sb.skill_id = sc.id
          and sb.revoked_at is null
      ) as has_verified_badge,
      exists (
        select 1 from public.skill_gap_records sgr
        where sgr.student_id = sp.user_id
          and sgr.skill_id = sc.id
          and sgr.gap_status = 'demonstrated_gap'
      ) as has_demonstrated_gap,
      exists (
        select 1 from public.skill_gap_records sgr
        where sgr.student_id = sp.user_id
          and sgr.skill_id = sc.id
          and sgr.gap_status = 'unassessed'
      ) as is_unassessed
    from public.profiles p
    join public.student_profiles sp on sp.user_id = p.id
    join district_totals dtot
      on dtot.state_code = p.state_code and dtot.district_code = p.district_code
    join public.skills_catalog sc on true
    left join public.digital_twins dt on dt.student_id = sp.user_id
    where p.role = 'student'
      and p.is_active = true
      and (
        exists (select 1 from public.skill_badges sb where sb.student_id = sp.user_id and sb.skill_id = sc.id and sb.revoked_at is null)
        or exists (select 1 from public.skill_gap_records sgr where sgr.student_id = sp.user_id and sgr.skill_id = sc.id)
      )
  ),
  aggregated as (
    select
      ssm.state_code,
      ssm.district_code,
      ssm.skill_id,
      ssm.skill_name,
      count(distinct ssm.student_id) as total_students,
      count(distinct ssm.student_id) filter (where ssm.has_verified_badge) as verified_students,
      count(distinct ssm.student_id) filter (where ssm.has_demonstrated_gap and not ssm.has_verified_badge) as demonstrated_gap_students,
      count(distinct ssm.student_id) filter (where ssm.is_unassessed and not ssm.has_verified_badge and not ssm.has_demonstrated_gap) as unassessed_students,
      round(avg(ssm.readiness_score), 2) as avg_readiness_score,
      dtot.district_student_total
    from student_skill_matrix ssm
    join district_totals dtot
      on dtot.state_code = ssm.state_code and dtot.district_code = ssm.district_code
    group by ssm.state_code, ssm.district_code, ssm.skill_id, ssm.skill_name, dtot.district_student_total
    having count(distinct ssm.student_id) >= 10
      -- Complementary-set differencing protection:
      -- Suppress cell if remaining students in the district form a non-zero group < 10
      and (
        dtot.district_student_total = count(distinct ssm.student_id)
        or (dtot.district_student_total - count(distinct ssm.student_id)) >= 10
      )
  )
  select
    a.state_code,
    a.district_code,
    a.skill_id,
    a.skill_name,
    a.total_students,
    a.verified_students,
    a.demonstrated_gap_students,
    a.unassessed_students,
    a.avg_readiness_score,
    coalesce((
      select sum(isd.open_opportunity_count)::bigint
      from public.industry_skill_demand isd
      where isd.state_code = a.state_code
        and isd.district_code = a.district_code
        and isd.skill_id = a.skill_id
    ), 0::bigint) as open_demand_count
  from aggregated a
  order by a.state_code, a.district_code, a.demonstrated_gap_students desc;
end;
$$;

revoke all on function public.get_government_regional_skill_gaps(text, text) from public, anon;
grant execute on function public.get_government_regional_skill_gaps(text, text) to authenticated;

-- =========================================================
-- 3. JURISDICTION-ENFORCED K-ANONYMOUS EMPLOYMENT OUTCOMES RPC
-- =========================================================
create or replace function public.get_government_regional_outcomes(
  p_state_code text default null,
  p_district_code text default null
)
returns table (
  state_code text,
  district_code text,
  program_id uuid,
  program_title text,
  enrolled_students bigint,
  completed_students bigint,
  placed_or_interning_students bigint,
  avg_post_score numeric
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_is_admin boolean;
  v_level text;
  v_gov_state text;
  v_gov_district text;
  v_eff_state text;
  v_eff_district text;
begin
  v_is_admin := public.is_admin();

  if not v_is_admin then
    select gj.level, gj.state_code, gj.district_code
    into v_level, v_gov_state, v_gov_district
    from public.government_jurisdictions gj
    join public.profiles p on p.id = gj.user_id
    where gj.user_id = auth.uid()
      and gj.is_active = true
      and p.role = 'government'
      and p.verification_status = 'verified'
      and p.is_active = true;

    if v_level is null then
      raise exception 'Access denied: authorized government jurisdiction required';
    end if;

    if v_level = 'state' then
      if p_state_code is not null and p_state_code <> v_gov_state then
        raise exception 'Jurisdiction violation: state access restricted to %', v_gov_state;
      end if;
      v_eff_state := v_gov_state;
      v_eff_district := p_district_code;
    elsif v_level = 'district' then
      if p_state_code is not null and p_state_code <> v_gov_state then
        raise exception 'Jurisdiction violation: state access restricted to %', v_gov_state;
      end if;
      if p_district_code is not null and p_district_code <> v_gov_district then
        raise exception 'Jurisdiction violation: district access restricted to %', v_gov_district;
      end if;
      v_eff_state := v_gov_state;
      v_eff_district := v_gov_district;
    else
      v_eff_state := p_state_code;
      v_eff_district := p_district_code;
    end if;
  else
    v_eff_state := p_state_code;
    v_eff_district := p_district_code;
  end if;

  return query
  select
    rtp.state_code,
    coalesce(rtp.district_code, 'STATEWIDE') as district_code,
    rtp.id as program_id,
    rtp.title as program_title,
    count(distinct te.student_id) as enrolled_students,
    count(distinct te.student_id) filter (where te.status = 'completed') as completed_students,
    count(distinct eo.student_id) filter (where eo.outcome_type in ('placed', 'internship', 'apprenticeship')) as placed_or_interning_students,
    round(avg(pc.post_score), 2) as avg_post_score
  from public.regional_training_programs rtp
  join public.training_enrollments te on te.program_id = rtp.id
  left join public.program_completions pc on pc.enrollment_id = te.id
  left join public.employment_outcomes eo on eo.enrollment_id = te.id
  where (v_eff_state is null or rtp.state_code = v_eff_state)
    and (v_eff_district is null or rtp.district_code = v_eff_district)
  group by rtp.state_code, rtp.district_code, rtp.id, rtp.title
  having count(distinct te.student_id) >= 10
    and (
      count(distinct eo.student_id) = 0
      or count(distinct eo.student_id) >= 10
    );
end;
$$;

revoke all on function public.get_government_regional_outcomes(text, text) from public, anon;
grant execute on function public.get_government_regional_outcomes(text, text) to authenticated;


-- ----------------------------------------------------------------------------
-- STEP 5: Verify RLS coverage on all expected public tables
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  total_tables INTEGER;
  unprotected_tables TEXT;
BEGIN
  SELECT count(*), string_agg(c.relname, ', ' ORDER BY c.relname)
  INTO total_tables, unprotected_tables
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'r'
    AND c.relrowsecurity = false;

  IF unprotected_tables IS NOT NULL THEN
    RAISE EXCEPTION 'RLS verification failed! Unprotected tables: %', unprotected_tables;
  END IF;

  SELECT count(*) INTO total_tables
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'r';

  IF total_tables < 91 THEN
    RAISE EXCEPTION 'Expected at least 91 public tables, found %', total_tables;
  END IF;

  RAISE NOTICE 'SUCCESS: All % public tables have RLS enabled.', total_tables;
END $$;

COMMIT;
