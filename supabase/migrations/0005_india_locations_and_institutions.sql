-- ============================================================================
-- YUVA BHARATH — Migration 0005: India Locations & Authoritative Institutions
-- ============================================================================
-- Incremental migration. Do NOT rerun 0001-0004.
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.india_states (
  code text PRIMARY KEY,
  name text NOT NULL UNIQUE,
  type text NOT NULL CHECK (type IN ('state', 'union_territory')),
  lgd_code text,
  source text NOT NULL DEFAULT 'LGD',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.india_districts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  state_code text NOT NULL REFERENCES public.india_states(code) ON DELETE CASCADE,
  name text NOT NULL,
  lgd_code text,
  source text NOT NULL DEFAULT 'LGD',
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (state_code, name)
);

CREATE TABLE IF NOT EXISTS public.institutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  official_identifier text NOT NULL UNIQUE,
  name text NOT NULL,
  acronym text,
  aliases text[] NOT NULL DEFAULT '{}',
  institution_type text NOT NULL CHECK (
    institution_type IN ('university', 'engineering', 'polytechnic', 'degree', 'other')
  ),
  university_affiliation text,
  state_code text NOT NULL REFERENCES public.india_states(code),
  district_name text NOT NULL,
  city text,
  available_programs text[] NOT NULL DEFAULT '{}',
  available_branches text[] NOT NULL DEFAULT '{}',
  source text NOT NULL,
  academic_year text,
  imported_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_india_districts_state ON public.india_districts (state_code, name);
CREATE INDEX IF NOT EXISTS idx_institutions_state_dist ON public.institutions (state_code, district_name);
CREATE INDEX IF NOT EXISTS idx_institutions_type ON public.institutions (institution_type);
CREATE INDEX IF NOT EXISTS idx_institutions_name_lower ON public.institutions (lower(name));
CREATE INDEX IF NOT EXISTS idx_institutions_acronym_lower ON public.institutions (lower(acronym));

ALTER TABLE public.india_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.india_districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'india_states' AND policyname = 'p_india_states_read') THEN
    CREATE POLICY p_india_states_read ON public.india_states FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'india_districts' AND policyname = 'p_india_districts_read') THEN
    CREATE POLICY p_india_districts_read ON public.india_districts FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'institutions' AND policyname = 'p_institutions_read') THEN
    CREATE POLICY p_institutions_read ON public.institutions FOR SELECT USING (true);
  END IF;
END $$;

GRANT SELECT ON public.india_states, public.india_districts, public.institutions TO anon, authenticated;

COMMIT;
