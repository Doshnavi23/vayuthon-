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
