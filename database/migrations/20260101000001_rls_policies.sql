-- Row Level Security policies

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scan_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diseases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_limits ENABLE ROW LEVEL SECURITY;

-- profiles
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- plants
CREATE POLICY "Users manage own plants"
  ON public.plants FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- scans
CREATE POLICY "Users manage own scans"
  ON public.scans FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- scan_results (via scan ownership)
CREATE POLICY "Users view own scan results"
  ON public.scan_results FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.scans s
      WHERE s.id = scan_id AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "Users insert own scan results"
  ON public.scan_results FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.scans s
      WHERE s.id = scan_id AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "Users update own scan results"
  ON public.scan_results FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.scans s
      WHERE s.id = scan_id AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "Users delete own scan results"
  ON public.scan_results FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.scans s
      WHERE s.id = scan_id AND s.user_id = auth.uid()
    )
  );

-- diseases — public read
CREATE POLICY "Anyone authenticated can read diseases"
  ON public.diseases FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Service role manages diseases"
  ON public.diseases FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- conversations
CREATE POLICY "Users manage own conversations"
  ON public.conversations FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- chat_messages
CREATE POLICY "Users manage messages in own conversations"
  ON public.chat_messages FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  );

-- reminders
CREATE POLICY "Users manage own reminders"
  ON public.reminders FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- feedback
CREATE POLICY "Users manage own feedback"
  ON public.feedback FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- usage_limits — users can read own; writes via service role / security definer
CREATE POLICY "Users read own usage"
  ON public.usage_limits FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Service role manages usage"
  ON public.usage_limits FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);