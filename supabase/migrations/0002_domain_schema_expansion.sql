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
