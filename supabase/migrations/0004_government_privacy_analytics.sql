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
