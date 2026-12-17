-- YUVA BHARATH — Seed 003: Authoritative Institutions
-- Populate from official AICTE / AISHE / UGC CSV exports using:
--   node scripts/import-india-education-data.mjs --input data/india/aicte_institutions.csv --source AICTE --year 2025-26
BEGIN;
-- No fabricated records included. Add verified INSERT ... ON CONFLICT (official_identifier) DO NOTHING rows here.
COMMIT;
