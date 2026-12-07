-- ============================================================================
-- ARISE Real-Life RPG: Migration 002 — Multi-Category Challenges & Progress
-- Aligns Postgres schema with Social/Arena domain types (fitness, martial,
-- productivity, habit, friendly stakes, and milestone targets).
-- ============================================================================

ALTER TABLE public.challenges
  DROP CONSTRAINT IF EXISTS challenges_mode_check;

ALTER TABLE public.challenges
  ADD CONSTRAINT challenges_mode_check
  CHECK (mode IN ('timed', 'max', 'milestone', 'streak'));

ALTER TABLE public.challenges
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'fitness'
    CHECK (category IN ('fitness', 'martial', 'productivity', 'habit')),
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS target_count INT CHECK (target_count IS NULL OR target_count >= 1),
  ADD COLUMN IF NOT EXISTS rules TEXT,
  ADD COLUMN IF NOT EXISTS stake TEXT,
  ADD COLUMN IF NOT EXISTS participant_progress JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Speed up ranked leaderboard partition queries
CREATE INDEX IF NOT EXISTS idx_challenge_entries_leaderboard
  ON public.challenge_entries (challenge_id, reps DESC, duration_seconds ASC)
  WHERE verification IN ('camera', 'competition');
