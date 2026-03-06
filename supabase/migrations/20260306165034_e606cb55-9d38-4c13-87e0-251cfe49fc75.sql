
-- Create enums for preference types and priority
CREATE TYPE public.preference_type AS ENUM (
  'shift_time', 'days_off', 'max_consecutive', 'min_days_off', 'shift_type', 'coworker', 'other'
);

CREATE TYPE public.preference_priority AS ENUM ('strong', 'soft');

-- Create provider_preferences table
CREATE TABLE public.provider_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  preference_type public.preference_type NOT NULL,
  label text NOT NULL,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_static boolean NOT NULL DEFAULT true,
  applies_to_month date,
  priority public.preference_priority NOT NULL DEFAULT 'soft',
  added_by_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.provider_preferences ENABLE ROW LEVEL SECURITY;

-- Users can read their own preferences
CREATE POLICY "Users can read own preferences"
ON public.provider_preferences FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Admins can read all preferences in their org
CREATE POLICY "Admins can read all preferences"
ON public.provider_preferences FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin')
);

-- Users can insert own preferences
CREATE POLICY "Users can insert own preferences"
ON public.provider_preferences FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));

-- Users can update own preferences
CREATE POLICY "Users can update own preferences"
ON public.provider_preferences FOR UPDATE
TO authenticated
USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));

-- Users can delete own preferences
CREATE POLICY "Users can delete own preferences"
ON public.provider_preferences FOR DELETE
TO authenticated
USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));
