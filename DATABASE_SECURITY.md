# DATABASE_SECURITY — YUVA BHARATH Security & Privacy Architecture

## 1. Defense-in-Depth Layers

1. **Default-Deny Privileges (`0003_security_rls_and_grants.sql`):**
   - `REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;`
   - `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` enforced and programmatically asserted across **100% of `public` base tables**.
   - Explicit minimal `GRANT SELECT/INSERT/UPDATE/DELETE` issued only where required.
2. **Anti-Privilege-Escalation Triggers:**
   - `trg_profiles_anti_escalation`: Blocks non-admin / non-`service_role` users from changing `role`, `verification_status`, `is_active`, or `suspended_reason`.
   - `trg_student_skills_no_self_verify`: Blocks students from inserting or updating `is_verified = true`, `verified_badge_id`, or `source = 'verified_assessment'`.
   - `trg_audit_logs_immutable`: Prevents any `UPDATE` or `DELETE` on `audit_logs`.
3. **Assessment Integrity:**
   - `assessment_questions` has **all privileges revoked** from `anon` and `authenticated` (answer keys and `hidden_test_cases` are accessible only to `service_role`).
   - Students fetch active test questions exclusively through `public.get_assessment_questions_for_session(p_session_id)`, which validates ownership + `status = 'in_progress'` and projects zero answer columns.
4. **Cross-Organization & Document Isolation:**
   - `organizations`, `organization_members`, `opportunities`, `applications`, and `interview_schedules` isolate tenants via `public.is_org_member(org_id)` and `public.is_verified_org_member(org_id)`.
   - `documents` allows access only to `owner_user_id`, `admin`, org members, or active non-revoked, non-expired rows in `document_sharing_permissions`.
5. **Public QR Credential Verification:**
   - `public.verify_qr_credential(p_qr_hash)` returns only credential kind, title, level, timestamp, and validity boolean — zero student names, emails, or IDs.

## 2. Government Zero-PII Privacy Firewall (`0004_government_privacy_analytics.sql`)

Government officials **never** query `profiles` (other than their own row), `student_profiles`, `resumes`, `documents`, `verification_sessions`, `applications`, or `employment_outcomes`.

All regional intelligence queries pass through reviewed `SECURITY DEFINER` RPCs (`SET search_path = public, pg_temp`):
- `public.get_government_regional_skill_gaps(p_state_code, p_district_code)`
- `public.get_government_regional_outcomes(p_state_code, p_district_code)`

### Privacy Guarantees Enforced Inside SQL
1. **Jurisdiction Lock:** State-level officials cannot query other states; district-level officials cannot query other districts or states.
2. **Minimum Cohort Threshold (k-Anonymity):** Cells with fewer than `10` distinct students are suppressed (`HAVING count(distinct student_id) >= 10`).
3. **Complementary-Set Differencing Protection:** If `(district_student_total - matched_students)` falls between `1` and `9`, the cell is suppressed so an attacker cannot subtract a skill count from total district students to isolate a small group.
4. **Null Skill Exclusion:** `skill_id IS NOT NULL` is strictly required.
5. **Unassessed vs. Demonstrated Gap Distinction:** Separately counts `verified_students`, `demonstrated_gap_students`, and `unassessed_students`.

## 3. API Hardening (`apps/api`)
- `express-rate-limit` mounted globally (`120 req/min`) and strictly (`40 req/min`) on metadata endpoints.
- Public `/api/v1/health` exposes only `{ service, status, version, uptimeSeconds }` — zero config, environment, or secret flags.
- `/api/v1/meta/architecture` and `/api/v1/meta/roles` require admin auth in production (and `X-YB-Internal-Shell: phase1-dev` in development).
- `/api/v1/internal/diagnostics` strictly requires authenticated admin authorization.
- Malformed JSON payloads return `400 INVALID_JSON` instead of leaking stack/parse errors as `500`.
