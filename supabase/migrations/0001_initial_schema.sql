-- YUVA BHARATH — Phase 1 Baseline PostgreSQL Schema Blueprint
-- Target: Supabase PostgreSQL 15+
-- Note: Executed and expanded with full domain triggers in Phase 2.

create extension if not exists "pgcrypto";

-- =========================================================
-- 1. ENUMS
-- =========================================================
create type public.user_role as enum (
  'student',
  'recruiter',
  'organizer',
  'college',
  'mentor',
  'government',
  'admin'
);

create type public.verification_status as enum (
  'pending',
  'under_review',
  'verified',
  'rejected',
  'suspended'
);

create type public.opportunity_category as enum (
  'central_govt',
  'state_govt',
  'private_software',
  'private_non_software',
  'internship',
  'scholarship',
  'higher_ed',
  'certification',
  'workshop',
  'practice_assessment'
);

create type public.event_type as enum (
  'hackathon',
  'coding_competition',
  'ideathon',
  'business_competition'
);

-- =========================================================
-- 2. REFERENCE GEOGRAPHY & CORE IDENTITY
-- =========================================================
create table if not exists public.states_districts (
  state_code text not null,
  state_name text not null,
  district_code text not null,
  district_name text not null,
  region_zone text not null,
  primary key (state_code, district_code)
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text,
  role public.user_role not null default 'student',
  verification_status public.verification_status not null default 'pending',
  preferred_language text not null default 'en',
  state_code text,
  district_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  org_type text not null check (org_type in ('company', 'college', 'organizer_body', 'training_partner')),
  name text not null,
  registration_identifier text,
  official_domain text,
  website_url text,
  state_code text,
  district_code text,
  verification_status public.verification_status not null default 'under_review',
  verified_by uuid references public.profiles(id),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_role text not null default 'manager',
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

-- =========================================================
-- 3. STUDENT EMPOWERMENT, DIGITAL TWIN & VERIFICATION
-- =========================================================
create table if not exists public.student_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  college_id uuid references public.organizations(id),
  department text,
  degree text,
  graduation_year int,
  cgpa numeric(4,2),
  career_interests text[] not null default '{}',
  target_roles text[] not null default '{}',
  portfolio_slug text unique,
  portfolio_config jsonb not null default '{}'::jsonb,
  consent_camera_default boolean not null default false,
  linkedin_connected boolean not null default false
);

create table if not exists public.skills_catalog (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null,
  domain_tags text[] not null default '{}'
);

create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  file_size_bytes int not null,
  parsed_payload jsonb,
  ats_score numeric(5,2),
  ats_breakdown jsonb,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.digital_twins (
  student_id uuid primary key references public.student_profiles(user_id) on delete cascade,
  readiness_score numeric(5,2) not null default 0,
  claimed_skills jsonb not null default '[]'::jsonb,
  verified_skills jsonb not null default '[]'::jsonb,
  skill_gaps jsonb not null default '[]'::jsonb,
  career_simulations jsonb not null default '[]'::jsonb,
  last_recomputed_at timestamptz not null default now()
);

create table if not exists public.verification_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  skill_id uuid not null references public.skills_catalog(id),
  mode text not null check (mode in ('camera_proctored', 'supervised_center')),
  consent_accepted_at timestamptz not null,
  consent_version text not null,
  coding_submission jsonb,
  viva_transcript jsonb,
  tab_switch_count int not null default 0,
  presence_anomaly_count int not null default 0,
  risk_score numeric(5,2) not null default 0,
  status text not null check (status in ('in_progress', 'submitted', 'flagged_for_review', 'passed', 'failed')),
  reviewed_by uuid references public.profiles(id),
  review_notes text,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.skill_badges (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  skill_id uuid not null references public.skills_catalog(id),
  verification_session_id uuid not null references public.verification_sessions(id),
  badge_level text not null check (badge_level in ('foundational', 'proficient', 'expert')),
  score numeric(5,2) not null,
  qr_verification_hash text not null unique,
  issued_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz
);

-- =========================================================
-- 4. OPPORTUNITIES, APPLICATIONS & EVENTS
-- =========================================================
create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  posted_by_org_id uuid references public.organizations(id),
  posted_by_user_id uuid not null references public.profiles(id),
  category public.opportunity_category not null,
  title text not null,
  description text not null,
  required_skills uuid[] not null default '{}',
  eligibility_rules jsonb not null default '{}'::jsonb,
  location_state text,
  location_district text,
  is_remote boolean not null default false,
  application_deadline timestamptz,
  fraud_risk_score numeric(5,2) not null default 0,
  moderation_status text not null default 'pending' check (moderation_status in ('pending', 'approved', 'flagged', 'rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.smart_application_drafts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  form_state jsonb not null default '{}'::jsonb,
  formready_report jsonb not null default '{}'::jsonb,
  privacysafe_alerts jsonb not null default '[]'::jsonb,
  conflict_alerts jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  unique (student_id, opportunity_id)
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  resume_id uuid references public.resumes(id),
  attached_badge_ids uuid[] not null default '{}',
  cover_letter_text text,
  status text not null default 'submitted' check (status in ('submitted', 'shortlisted', 'assessment', 'interview', 'offered', 'rejected', 'withdrawn')),
  rejection_feedback text,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, opportunity_id)
);

-- =========================================================
-- 5. GOVERNMENT REGIONAL INTELLIGENCE (ZERO PII) & AUDIT
-- =========================================================
create table if not exists public.government_jurisdictions (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  level text not null check (level in ('central', 'state', 'district')),
  state_code text,
  district_code text,
  department_name text not null,
  authorized_by uuid not null references public.profiles(id),
  authorized_at timestamptz not null default now()
);

create table if not exists public.regional_training_programs (
  id uuid primary key default gen_random_uuid(),
  state_code text not null,
  district_code text,
  target_skill_id uuid not null references public.skills_catalog(id),
  title text not null,
  approval_status text not null default 'ai_draft' check (approval_status in ('ai_draft', 'district_review', 'state_approved', 'active', 'completed', 'rejected')),
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  allocated_center_org_id uuid references public.organizations(id),
  capacity int not null default 50,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_generated_courses (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.regional_training_programs(id) on delete cascade,
  language_code text not null default 'en',
  syllabus jsonb not null,
  modules jsonb not null,
  generated_model text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles(id),
  actor_role public.user_role,
  action text not null,
  resource_type text not null,
  resource_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Zero-PII K-Anonymous Regional Skill View (Minimum Cohort >= 10)
create or replace view public.v_regional_skill_summary as
select
  p.state_code,
  p.district_code,
  sb.skill_id,
  count(distinct p.id) as student_count,
  count(distinct sb.id) as verified_badge_count,
  round(avg(dt.readiness_score), 2) as avg_readiness_score
from public.profiles p
join public.student_profiles sp on sp.user_id = p.id
left join public.digital_twins dt on dt.student_id = sp.user_id
left join public.skill_badges sb on sb.student_id = sp.user_id and sb.revoked_at is null
where p.role = 'student'
  and p.state_code is not null
group by p.state_code, p.district_code, sb.skill_id
having count(distinct p.id) >= 10;

-- Enable Row Level Security (Baseline policies added in Phase 2)
alter table public.profiles enable row level security;
alter table public.student_profiles enable row level security;
alter table public.resumes enable row level security;
alter table public.digital_twins enable row level security;
alter table public.verification_sessions enable row level security;
alter table public.skill_badges enable row level security;
alter table public.smart_application_drafts enable row level security;
alter table public.applications enable row level security;
alter table public.government_jurisdictions enable row level security;
alter table public.audit_logs enable row level security;
