-- ============================================================================
-- ARISE Real-Life RPG: Supabase Database Schema & Security Migration 001
-- ============================================================================

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  hunter_name TEXT UNIQUE NOT NULL,
  level INT NOT NULL DEFAULT 1 CHECK (level >= 1),
  rank TEXT NOT NULL DEFAULT 'E' CHECK (rank IN ('E', 'D', 'C', 'B', 'A', 'S', 'National Level')),
  total_xp INT NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 2. FRIENDSHIPS TABLE
CREATE TABLE IF NOT EXISTS public.friendships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  addressee UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT friendships_no_self_friend CHECK (requester <> addressee),
  CONSTRAINT friendships_unique_pair UNIQUE (requester, addressee)
);

-- 3. CHALLENGES TABLE
CREATE TABLE IF NOT EXISTS public.challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  exercise TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('timed', 'max')),
  duration_seconds INT NOT NULL CHECK (duration_seconds > 0),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('upcoming', 'active', 'finished')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT challenges_valid_dates CHECK (ends_at > starts_at)
);

-- 4. CHALLENGE PARTICIPANTS TABLE
CREATE TABLE IF NOT EXISTS public.challenge_participants (
  challenge_id UUID NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (challenge_id, user_id)
);

-- 5. CHALLENGE ENTRIES TABLE
CREATE TABLE IF NOT EXISTS public.challenge_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id UUID NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reps INT NOT NULL CHECK (reps >= 0),
  verification TEXT NOT NULL CHECK (verification IN ('manual', 'camera', 'competition', 'unranked')),
  avg_confidence NUMERIC(4,3) CHECK (avg_confidence IS NULL OR (avg_confidence >= 0 AND avg_confidence <= 1)),
  duration_seconds INT NOT NULL CHECK (duration_seconds > 0),
  flags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 6. PLAUSIBILITY & ACTIVE STATUS TRIGGER FUNCTION
CREATE OR REPLACE FUNCTION public.validate_challenge_entry()
RETURNS TRIGGER AS $$
DECLARE
  v_challenge RECORD;
BEGIN
  -- Verify challenge exists and is active
  SELECT * INTO v_challenge FROM public.challenges WHERE id = NEW.challenge_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Challenge does not exist.';
  END IF;

  IF timezone('utc', now()) < v_challenge.starts_at OR timezone('utc', now()) > v_challenge.ends_at THEN
    RAISE EXCEPTION 'Entries can only be submitted while the challenge is active.';
  END IF;

  -- Server-side anti-cheat: reject impossible rep cadences (> 3.0 reps/sec)
  IF NEW.duration_seconds > 0 AND (NEW.reps::FLOAT / NEW.duration_seconds::FLOAT) > 3.0 THEN
    RAISE EXCEPTION 'Plausibility limit exceeded: impossible rep cadence for %.', v_challenge.exercise;
  END IF;

  -- Filter to unranked if confidence is below 0.50 or verification is manual
  IF NEW.verification = 'camera' AND (NEW.avg_confidence IS NULL OR NEW.avg_confidence < 0.50) THEN
    NEW.verification := 'unranked';
  ELSIF NEW.verification = 'manual' THEN
    NEW.verification := 'unranked';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_validate_challenge_entry
  BEFORE INSERT ON public.challenge_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_challenge_entry();

-- 7. RANKED LEADERBOARD VIEW
CREATE OR REPLACE VIEW public.challenge_leaderboard AS
SELECT
  ce.id AS entry_id,
  ce.challenge_id,
  ce.user_id,
  p.hunter_name,
  p.level AS hunter_level,
  p.rank AS hunter_rank,
  ce.reps,
  ce.duration_seconds,
  ce.verification,
  ce.avg_confidence,
  ce.created_at,
  DENSE_RANK() OVER (
    PARTITION BY ce.challenge_id
    ORDER BY ce.reps DESC, ce.duration_seconds ASC
  ) AS leaderboard_rank
FROM public.challenge_entries ce
JOIN public.profiles p ON p.id = ce.user_id
WHERE ce.verification IN ('camera', 'competition');

-- 8. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_entries ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Public profiles are readable by authenticated users"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update only their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Friendships policies
CREATE POLICY "Users can view friendships they are part of"
  ON public.friendships FOR SELECT
  TO authenticated
  USING (auth.uid() = requester OR auth.uid() = addressee);

CREATE POLICY "Users can create friend requests as requester"
  ON public.friendships FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = requester);

CREATE POLICY "Addressee can update friendship status"
  ON public.friendships FOR UPDATE
  TO authenticated
  USING (auth.uid() = addressee)
  WITH CHECK (auth.uid() = addressee);

CREATE POLICY "Members can delete friendship"
  ON public.friendships FOR DELETE
  TO authenticated
  USING (auth.uid() = requester OR auth.uid() = addressee);

-- Challenges policies
CREATE POLICY "Anyone authenticated can view challenges"
  ON public.challenges FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create challenges as creator"
  ON public.challenges FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = creator);

CREATE POLICY "Creator can update challenge"
  ON public.challenges FOR UPDATE
  TO authenticated
  USING (auth.uid() = creator)
  WITH CHECK (auth.uid() = creator);

-- Challenge participants policies
CREATE POLICY "Anyone authenticated can view challenge participants"
  ON public.challenge_participants FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can join challenges as themselves"
  ON public.challenge_participants FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Challenge entries policies
CREATE POLICY "Users can view entries for challenges"
  ON public.challenge_entries FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can submit entries only for themselves"
  ON public.challenge_entries FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);
