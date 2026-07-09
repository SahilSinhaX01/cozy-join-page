
-- Coder accounts: linked handles per user
CREATE TABLE public.coder_accounts (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  leetcode_handle text,
  codeforces_handle text,
  github_handle text,
  last_synced_at timestamptz,
  last_sync_status jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.coder_accounts TO authenticated;
GRANT ALL ON public.coder_accounts TO service_role;
ALTER TABLE public.coder_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own coder_accounts" ON public.coder_accounts FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Platform stats: one row per (user, platform)
CREATE TABLE public.platform_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('leetcode','codeforces','github')),
  handle text NOT NULL,
  total_solved integer NOT NULL DEFAULT 0,
  easy_solved integer NOT NULL DEFAULT 0,
  medium_solved integer NOT NULL DEFAULT 0,
  hard_solved integer NOT NULL DEFAULT 0,
  rating integer,
  max_rating integer,
  rank text,
  contests_count integer NOT NULL DEFAULT 0,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  extra jsonb NOT NULL DEFAULT '{}'::jsonb,
  synced_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, platform)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.platform_stats TO authenticated;
GRANT ALL ON public.platform_stats TO service_role;
ALTER TABLE public.platform_stats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own platform_stats" ON public.platform_stats FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Unified submissions feed
CREATE TABLE public.submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('leetcode','codeforces','github')),
  external_id text NOT NULL,
  title text NOT NULL,
  url text,
  difficulty text,
  language text,
  verdict text,
  tags text[] NOT NULL DEFAULT '{}',
  solved_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, platform, external_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.submissions TO authenticated;
GRANT ALL ON public.submissions TO service_role;
CREATE INDEX submissions_user_time_idx ON public.submissions (user_id, solved_at DESC);
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own submissions" ON public.submissions FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Contest history
CREATE TABLE public.contests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('leetcode','codeforces','github')),
  external_id text NOT NULL,
  name text NOT NULL,
  rank integer,
  old_rating integer,
  new_rating integer,
  rating_change integer,
  participated_at timestamptz NOT NULL,
  UNIQUE (user_id, platform, external_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contests TO authenticated;
GRANT ALL ON public.contests TO service_role;
CREATE INDEX contests_user_time_idx ON public.contests (user_id, participated_at DESC);
ALTER TABLE public.contests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own contests" ON public.contests FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Daily activity for heatmap
CREATE TABLE public.daily_activity (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day date NOT NULL,
  leetcode_count integer NOT NULL DEFAULT 0,
  codeforces_count integer NOT NULL DEFAULT 0,
  github_count integer NOT NULL DEFAULT 0,
  total_count integer GENERATED ALWAYS AS (leetcode_count + codeforces_count + github_count) STORED,
  PRIMARY KEY (user_id, day)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_activity TO authenticated;
GRANT ALL ON public.daily_activity TO service_role;
ALTER TABLE public.daily_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own daily_activity" ON public.daily_activity FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- updated_at trigger for coder_accounts
CREATE TRIGGER coder_accounts_updated_at
  BEFORE UPDATE ON public.coder_accounts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
