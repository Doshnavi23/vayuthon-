-- Additive security & integrity constraints (Phase 3)
-- 1. Prevent concurrent double-booking of the same mentor slot for active bookings
CREATE UNIQUE INDEX IF NOT EXISTS ux_mentor_bookings_active_slot
  ON public.mentor_bookings (mentor_id, scheduled_at)
  WHERE status IN ('pending', 'confirmed');

-- 2. Prevent duplicate hackathon evaluations by the same judge for the same submission
CREATE UNIQUE INDEX IF NOT EXISTS ux_hackathon_evaluations_judge_submission
  ON public.hackathon_evaluations (submission_id, judge_id);
