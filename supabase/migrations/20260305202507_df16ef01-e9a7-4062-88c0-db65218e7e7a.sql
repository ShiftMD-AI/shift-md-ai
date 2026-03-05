
-- Schedule publication scoping
CREATE TYPE public.publication_scope AS ENUM ('global', 'location', 'role', 'employment_type', 'individual');

CREATE TABLE public.schedule_publications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INTEGER NOT NULL CHECK (year BETWEEN 2020 AND 2100),
  scope_type publication_scope NOT NULL DEFAULT 'global',
  scope_value TEXT, -- null for global; location name, role, FT/PT, or user_id for others
  published_by UUID REFERENCES auth.users(id),
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (year, month, scope_type, scope_value)
);

ALTER TABLE public.schedule_publications ENABLE ROW LEVEL SECURITY;

-- All authenticated users can read publication status (providers need to check their lock)
CREATE POLICY "Authenticated users can read publications"
  ON public.schedule_publications FOR SELECT
  TO authenticated
  USING (true);

-- Only authenticated users can manage (admin check can be refined later with roles)
CREATE POLICY "Authenticated users can insert publications"
  ON public.schedule_publications FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete publications"
  ON public.schedule_publications FOR DELETE
  TO authenticated
  USING (true);
