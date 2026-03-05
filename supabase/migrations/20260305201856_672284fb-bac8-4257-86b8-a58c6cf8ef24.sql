
-- Availability type enum
CREATE TYPE public.availability_type AS ENUM ('available', 'unavailable', 'preferred');

-- Provider availability entries
CREATE TABLE public.provider_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INTEGER NOT NULL CHECK (year BETWEEN 2020 AND 2100),
  day INTEGER NOT NULL CHECK (day BETWEEN 1 AND 31),
  type availability_type NOT NULL DEFAULT 'available',
  location TEXT,
  shift TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, year, month, day)
);

-- General notes per month submission
CREATE TABLE public.provider_availability_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INTEGER NOT NULL CHECK (year BETWEEN 2020 AND 2100),
  general_notes TEXT,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, year, month)
);

-- RLS
ALTER TABLE public.provider_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_availability_notes ENABLE ROW LEVEL SECURITY;

-- Providers can manage their own availability
CREATE POLICY "Users can read own availability"
  ON public.provider_availability FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own availability"
  ON public.provider_availability FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own availability"
  ON public.provider_availability FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own availability"
  ON public.provider_availability FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Admins can read all availability (all authenticated users can read all for now - admin role check can be added later)
CREATE POLICY "Authenticated users can read all availability"
  ON public.provider_availability FOR SELECT
  TO authenticated
  USING (true);

-- Notes policies
CREATE POLICY "Users can read own notes"
  ON public.provider_availability_notes FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own notes"
  ON public.provider_availability_notes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own notes"
  ON public.provider_availability_notes FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can read all notes"
  ON public.provider_availability_notes FOR SELECT
  TO authenticated
  USING (true);
