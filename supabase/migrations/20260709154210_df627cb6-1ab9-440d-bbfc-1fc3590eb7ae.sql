
CREATE TABLE public.sync_runs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('leetcode','codeforces','github')),
  handle TEXT NOT NULL,
  ok BOOLEAN NOT NULL,
  duration_ms INTEGER NOT NULL,
  error TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX sync_runs_user_started_idx ON public.sync_runs (user_id, started_at DESC);

GRANT SELECT, INSERT ON public.sync_runs TO authenticated;
GRANT ALL ON public.sync_runs TO service_role;

ALTER TABLE public.sync_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sync runs" ON public.sync_runs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sync runs" ON public.sync_runs
  FOR INSERT WITH CHECK (auth.uid() = user_id);
