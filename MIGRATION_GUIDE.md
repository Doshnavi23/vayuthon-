# MIGRATION_GUIDE — Ordered Migrations & Recovery

## 1. Ordered Migration Sequence

| Order | File | Purpose |
|---|---|---|
| `0001` | [0001_initial_schema.sql](./supabase/migrations/0001_initial_schema.sql) | Core enums, geography, profiles, organizations, student twin, verification, opportunities, gov tables |
| `0002` | [0002_domain_schema_expansion.sql](./supabase/migrations/0002_domain_schema_expansion.sql) | Normalized tables across all 7 portals (education, experience, docs, assessments, competitions, mentorship, govt, moderation), indexes, `updated_at` & `audit_logs` immutability triggers |
| `0003` | [0003_security_rls_and_grants.sql](./supabase/migrations/0003_security_rls_and_grants.sql) | Helper functions, anti-escalation triggers, 100% RLS enablement, least-privilege grants, policies, QR & assessment RPCs |
| `0004` | [0004_government_privacy_analytics.sql](./supabase/migrations/0004_government_privacy_analytics.sql) | Hardened `v_regional_skill_summary`, jurisdiction-locked k-anonymous (`n >= 10`) government analytics RPCs |

## 2. Rules for Safe Migration Authoring

- **Never run destructive resets** (`DROP SCHEMA`, `TRUNCATE`, or `DROP TABLE` on populated tables) in shared/production environments.
- Always use additive `CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`, and `CREATE OR REPLACE FUNCTION`.
- Wrap new schema changes in a new numbered migration (`0005_*.sql`) rather than editing already-applied production migrations.

## 3. Recovery Procedures

- **If a migration fails mid-execution in Supabase SQL Editor:** PostgreSQL runs a single statement/script transaction or stops at the failing statement. Inspect the exact failing line, fix the new migration file (or add a corrective `0005_*.sql` if earlier statements committed), and re-run idempotent DDL.
- **If an RLS policy accidentally blocks a legitimate workflow:** Issue a new forward migration (`0005_fix_<policy>.sql`) using `DROP POLICY IF EXISTS ...; CREATE POLICY ...;` and re-run the automated PostgreSQL RLS test suite before applying to live Supabase.
- **Database Backups:** Enable Supabase automated daily backups (and take a manual SQL dump snapshot via `pg_dump` before any major production schema migration).
