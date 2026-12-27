-- AgriVision AI — initial schema
-- Requires: supabase postgres with auth schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name text,
  avatar_url text,
  locale text DEFAULT 'en',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX profiles_created_at_idx ON public.profiles (created_at);

-- ---------------------------------------------------------------------------
-- plants (user garden records)
-- ---------------------------------------------------------------------------
CREATE TABLE public.plants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  name text NOT NULL,
  species text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX plants_user_id_idx ON public.plants (user_id);

-- ---------------------------------------------------------------------------
-- scans
-- ---------------------------------------------------------------------------
CREATE TYPE public.scan_status AS ENUM (
  'pending',
  'processing',
  'completed',
  'failed',
  'deleted'
);

CREATE TABLE public.scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  plant_id uuid REFERENCES public.plants (id) ON DELETE SET NULL,
  storage_path text NOT NULL,
  mime_type text,
  status public.scan_status NOT NULL DEFAULT 'pending',
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX scans_user_id_created_at_idx ON public.scans (user_id, created_at DESC);
CREATE UNIQUE INDEX scans_storage_path_user_unique ON public.scans (user_id, storage_path)
  WHERE status <> 'deleted';

-- ---------------------------------------------------------------------------
-- scan_results
-- ---------------------------------------------------------------------------
CREATE TABLE public.scan_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id uuid NOT NULL UNIQUE REFERENCES public.scans (id) ON DELETE CASCADE,
  schema_version text NOT NULL DEFAULT '1.0',
  payload jsonb NOT NULL,
  model_provider text,
  model_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX scan_results_scan_id_idx ON public.scan_results (scan_id);

-- ---------------------------------------------------------------------------
-- diseases (reference library — public read via RLS)
-- ---------------------------------------------------------------------------
CREATE TABLE public.diseases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  common_name text NOT NULL,
  scientific_name text,
  crops_affected text[] NOT NULL DEFAULT '{}',
  symptoms text NOT NULL,
  management_cultural text,
  management_chemical text,
  prevention text,
  sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX diseases_crops_gin_idx ON public.diseases USING gin (crops_affected);
CREATE INDEX diseases_common_name_idx ON public.diseases (lower(common_name));

-- ---------------------------------------------------------------------------
-- conversations & chat_messages
-- ---------------------------------------------------------------------------
CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  title text DEFAULT 'Agricultural chat',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX conversations_user_id_idx ON public.conversations (user_id, updated_at DESC);

CREATE TYPE public.chat_role AS ENUM ('user', 'assistant', 'system');

CREATE TABLE public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations (id) ON DELETE CASCADE,
  role public.chat_role NOT NULL,
  content text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX chat_messages_conversation_id_idx ON public.chat_messages (conversation_id, created_at);

-- ---------------------------------------------------------------------------
-- reminders
-- ---------------------------------------------------------------------------
CREATE TABLE public.reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  plant_id uuid REFERENCES public.plants (id) ON DELETE SET NULL,
  title text NOT NULL,
  body text,
  due_at timestamptz NOT NULL,
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX reminders_user_due_idx ON public.reminders (user_id, due_at)
  WHERE completed = false;

-- ---------------------------------------------------------------------------
-- feedback
-- ---------------------------------------------------------------------------
CREATE TABLE public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  scan_id uuid REFERENCES public.scans (id) ON DELETE SET NULL,
  rating smallint CHECK (rating >= 1 AND rating <= 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX feedback_user_id_idx ON public.feedback (user_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- usage_limits (rate limiting counters)
-- ---------------------------------------------------------------------------
CREATE TYPE public.usage_action AS ENUM (
  'analyze_plant',
  'agricultural_assistant',
  'delete_scan',
  'delete_account'
);

CREATE TABLE public.usage_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  action public.usage_action NOT NULL,
  window_start timestamptz NOT NULL,
  request_count integer NOT NULL DEFAULT 0,
  UNIQUE (user_id, action, window_start)
);

CREATE INDEX usage_limits_user_action_idx ON public.usage_limits (user_id, action, window_start DESC);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER plants_set_updated_at
  BEFORE UPDATE ON public.plants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER scans_set_updated_at
  BEFORE UPDATE ON public.scans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER diseases_set_updated_at
  BEFORE UPDATE ON public.diseases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER conversations_set_updated_at
  BEFORE UPDATE ON public.conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER reminders_set_updated_at
  BEFORE UPDATE ON public.reminders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();