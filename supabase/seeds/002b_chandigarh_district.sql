-- YUVA BHARATH — Incremental Seed 002b: Chandigarh District
BEGIN;
INSERT INTO public.india_districts (state_code, name, lgd_code, source)
VALUES ('CH', 'Chandigarh', '55', 'LGD')
ON CONFLICT (state_code, name) DO NOTHING;
COMMIT;
