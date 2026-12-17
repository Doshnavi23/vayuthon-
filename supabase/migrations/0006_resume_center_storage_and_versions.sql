-- ============================================================================
-- YUVA BHARATH — Migration 0006: Private Resume Storage & Version History
-- ============================================================================
-- Non-destructive, repeatable incremental migration.
-- ============================================================================

BEGIN;

-- 1. Private Supabase Storage bucket for student resumes (5 MB limit, PDF/DOCX)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'student-resumes',
  'student-resumes',
  false,
  5242880,
  ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

-- Ownership RLS policies on storage.objects (folder prefix = auth.uid())
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'p_student_resumes_select') THEN
    CREATE POLICY p_student_resumes_select ON storage.objects
      FOR SELECT TO authenticated
      USING (bucket_id = 'student-resumes' AND (storage.foldername(name))[1] = auth.uid()::text);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'p_student_resumes_insert') THEN
    CREATE POLICY p_student_resumes_insert ON storage.objects
      FOR INSERT TO authenticated
      WITH CHECK (bucket_id = 'student-resumes' AND (storage.foldername(name))[1] = auth.uid()::text);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'p_student_resumes_delete') THEN
    CREATE POLICY p_student_resumes_delete ON storage.objects
      FOR DELETE TO authenticated
      USING (bucket_id = 'student-resumes' AND (storage.foldername(name))[1] = auth.uid()::text);
  END IF;
END $$;

-- 2. Resume Version History table
CREATE TABLE IF NOT EXISTS public.resume_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resume_id uuid NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  version_number integer NOT NULL,
  title text NOT NULL,
  template_id text NOT NULL,
  structured_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_resume_versions_resume_version ON public.resume_versions (resume_id, version_number);

ALTER TABLE public.resume_versions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'resume_versions' AND policyname = 'p_resume_versions_own') THEN
    CREATE POLICY p_resume_versions_own ON public.resume_versions
      FOR ALL TO authenticated
      USING (
        student_id = auth.uid()
        AND EXISTS (SELECT 1 FROM public.resumes r WHERE r.id = resume_id AND r.student_id = auth.uid())
      )
      WITH CHECK (
        student_id = auth.uid()
        AND EXISTS (SELECT 1 FROM public.resumes r WHERE r.id = resume_id AND r.student_id = auth.uid())
      );
  END IF;
END $$;

GRANT SELECT, INSERT, DELETE ON public.resume_versions TO authenticated;

COMMIT;
