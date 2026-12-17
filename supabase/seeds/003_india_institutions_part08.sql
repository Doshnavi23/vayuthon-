-- YUVA BHARATH — Seed 003 Part 08 (11 rows)
BEGIN;
INSERT INTO public.institutions (official_identifier, name, institution_type, state_code, district_name, source)
VALUES
  ('R-10232', 'ICAR-National Research Institute for Integrated Pest Management', 'other', 'DL', 'South', 'AISHE (aishe-institutions-list@1.0.7)'),
  ('R-10233', 'ICAR Central Institute for Research on Goats', 'other', 'UP', 'Mathura', 'AISHE (aishe-institutions-list@1.0.7)'),
  ('R-10234', 'ICAR-National Institute on Foot and Mouth Disease', 'other', 'OD', 'Khordha', 'AISHE (aishe-institutions-list@1.0.7)'),
  ('R-10235', 'National Institute of Disaster Management', 'other', 'DL', 'North West', 'AISHE (aishe-institutions-list@1.0.7)'),
  ('R-10236', 'Indira Gandhi National Centre for the Arts', 'other', 'DL', 'New Delhi', 'AISHE (aishe-institutions-list@1.0.7)'),
  ('C-58647', 'Footwear Design and Development Institute - Bharuch', 'degree', 'GJ', 'Unknown', 'AISHE (aishe-institutions-list@1.0.7)'),
  ('C-16897', 'St. Aloysius College', 'degree', 'KA', 'Unknown', 'AISHE (aishe-institutions-list@1.0.7)'),
  ('S-156', 'T. A. Pai Management Institute, Manipal', 'other', 'KA', 'Unknown', 'AISHE (aishe-institutions-list@1.0.7)'),
  ('C-34195', 'Institute for research in reproduction (indian council of medical research)', 'degree', 'MH', 'Unknown', 'AISHE (aishe-institutions-list@1.0.7)'),
  ('C-26217', 'National Institute of Ayurveda, Jaipur', 'degree', 'RJ', 'Unknown', 'AISHE (aishe-institutions-list@1.0.7)'),
  ('C-45430', 'SRM Dental College', 'degree', 'TN', 'Unknown', 'AISHE (aishe-institutions-list@1.0.7)')
ON CONFLICT (official_identifier) DO NOTHING;
COMMIT;
