-- Fix overly permissive RLS policies flagged by Supabase linter

-- ============================================================
-- 1. notifications: scope INSERT to same-org users
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can insert notifications" ON public.notifications;
CREATE POLICY "Authenticated users can insert notifications"
  ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (
    user_id IN (
      SELECT ur.user_id FROM public.user_roles ur
      WHERE ur.organization_id = public.get_user_org_id(auth.uid())
    )
  );

-- ============================================================
-- 2. organizations: restrict INSERT to users without an org
-- ============================================================
DROP POLICY IF EXISTS "Authenticated can create org" ON public.organizations;
CREATE POLICY "Authenticated can create org"
  ON public.organizations FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_org_id(auth.uid()) IS NULL
  );

-- ============================================================
-- 3. schedule_preferences: scope to user's org
-- ============================================================
DROP POLICY IF EXISTS "authenticated_manage_preferences" ON public.schedule_preferences;
DROP POLICY IF EXISTS "authenticated_read_preferences" ON public.schedule_preferences;

CREATE POLICY "org_read_preferences"
  ON public.schedule_preferences FOR SELECT TO authenticated
  USING (organization_id = public.get_user_org_id(auth.uid()));

CREATE POLICY "org_manage_preferences"
  ON public.schedule_preferences FOR ALL TO authenticated
  USING (organization_id = public.get_user_org_id(auth.uid()))
  WITH CHECK (organization_id = public.get_user_org_id(auth.uid()));

-- ============================================================
-- 4. schedule_publications: add organization_id, scope policies
-- ============================================================

-- Add organization_id column
ALTER TABLE public.schedule_publications
  ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE;

-- Backfill existing rows from published_by user's org
UPDATE public.schedule_publications
  SET organization_id = public.get_user_org_id(published_by)
  WHERE organization_id IS NULL AND published_by IS NOT NULL;

-- Make it NOT NULL going forward
ALTER TABLE public.schedule_publications
  ALTER COLUMN organization_id SET NOT NULL;

-- Drop the old unique constraint and recreate with org_id
ALTER TABLE public.schedule_publications
  DROP CONSTRAINT IF EXISTS schedule_publications_year_month_scope_type_scope_value_key;
ALTER TABLE public.schedule_publications
  ADD CONSTRAINT schedule_publications_org_year_month_scope_key
  UNIQUE (organization_id, year, month, scope_type, scope_value);

-- Replace permissive policies with org-scoped ones
DROP POLICY IF EXISTS "Authenticated users can read publications" ON public.schedule_publications;
DROP POLICY IF EXISTS "Authenticated users can insert publications" ON public.schedule_publications;
DROP POLICY IF EXISTS "Authenticated users can delete publications" ON public.schedule_publications;

CREATE POLICY "org_read_publications"
  ON public.schedule_publications FOR SELECT TO authenticated
  USING (organization_id = public.get_user_org_id(auth.uid()));

CREATE POLICY "org_insert_publications"
  ON public.schedule_publications FOR INSERT TO authenticated
  WITH CHECK (organization_id = public.get_user_org_id(auth.uid()));

CREATE POLICY "org_delete_publications"
  ON public.schedule_publications FOR DELETE TO authenticated
  USING (organization_id = public.get_user_org_id(auth.uid()));

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_schedule_publications_org
  ON public.schedule_publications (organization_id);
