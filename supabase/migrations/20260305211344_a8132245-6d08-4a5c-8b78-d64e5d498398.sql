
-- ============================================================
-- Phase 1: Core tables for staff, schedules, roles, orgs
-- ============================================================

-- 1. Organizations
CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

-- 2. App roles enum + user_roles table
CREATE TYPE public.app_role AS ENUM ('admin', 'provider');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  UNIQUE (user_id, role, organization_id)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 3. Security definer function to check roles (avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Helper: get user's org id
CREATE OR REPLACE FUNCTION public.get_user_org_id(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT organization_id FROM public.user_roles
  WHERE user_id = _user_id LIMIT 1
$$;

-- 4. Staff members table
CREATE TABLE public.staff_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  initials text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'MD',
  employment_type text NOT NULL DEFAULT 'FT',
  monthly_hours integer NOT NULL DEFAULT 160,
  seniority integer NOT NULL DEFAULT 1,
  on_call_eligible boolean NOT NULL DEFAULT false,
  rotation_frequency integer,
  block_friday_before boolean NOT NULL DEFAULT false,
  block_monday_tuesday_after boolean NOT NULL DEFAULT false,
  pto_total integer NOT NULL DEFAULT 15,
  pto_used integer NOT NULL DEFAULT 0,
  sick_total integer NOT NULL DEFAULT 10,
  sick_used integer NOT NULL DEFAULT 0,
  cme_total integer NOT NULL DEFAULT 0,
  cme_used integer NOT NULL DEFAULT 0,
  availability_status text NOT NULL DEFAULT 'pending',
  submitted_date text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.staff_members ENABLE ROW LEVEL SECURITY;

-- 5. Schedule assignments table
CREATE TABLE public.schedule_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  staff_member_id uuid REFERENCES public.staff_members(id) ON DELETE CASCADE NOT NULL,
  month integer NOT NULL,
  year integer NOT NULL,
  day integer NOT NULL,
  shift text NOT NULL,
  is_draft boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.schedule_assignments ENABLE ROW LEVEL SECURITY;

-- Index for fast schedule queries
CREATE INDEX idx_schedule_assignments_lookup
ON public.schedule_assignments (organization_id, year, month);

-- ============================================================
-- RLS Policies
-- ============================================================

-- Organizations: members can read their own org
CREATE POLICY "Users can read own org"
ON public.organizations FOR SELECT TO authenticated
USING (id = public.get_user_org_id(auth.uid()));

-- User roles: users can read roles in their org
CREATE POLICY "Users can read roles in their org"
ON public.user_roles FOR SELECT TO authenticated
USING (organization_id = public.get_user_org_id(auth.uid()));

-- Staff members: org members can read, admins can write
CREATE POLICY "Org members can read staff"
ON public.staff_members FOR SELECT TO authenticated
USING (organization_id = public.get_user_org_id(auth.uid()));

CREATE POLICY "Admins can insert staff"
ON public.staff_members FOR INSERT TO authenticated
WITH CHECK (
  organization_id = public.get_user_org_id(auth.uid())
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Admins can update staff"
ON public.staff_members FOR UPDATE TO authenticated
USING (
  organization_id = public.get_user_org_id(auth.uid())
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Admins can delete staff"
ON public.staff_members FOR DELETE TO authenticated
USING (
  organization_id = public.get_user_org_id(auth.uid())
  AND public.has_role(auth.uid(), 'admin')
);

-- Schedule assignments: org members can read, admins can write
CREATE POLICY "Org members can read schedule"
ON public.schedule_assignments FOR SELECT TO authenticated
USING (organization_id = public.get_user_org_id(auth.uid()));

CREATE POLICY "Admins can insert schedule"
ON public.schedule_assignments FOR INSERT TO authenticated
WITH CHECK (
  organization_id = public.get_user_org_id(auth.uid())
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Admins can update schedule"
ON public.schedule_assignments FOR UPDATE TO authenticated
USING (
  organization_id = public.get_user_org_id(auth.uid())
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Admins can delete schedule"
ON public.schedule_assignments FOR DELETE TO authenticated
USING (
  organization_id = public.get_user_org_id(auth.uid())
  AND public.has_role(auth.uid(), 'admin')
);

-- Admins can manage their org
CREATE POLICY "Admins can update org"
ON public.organizations FOR UPDATE TO authenticated
USING (
  id = public.get_user_org_id(auth.uid())
  AND public.has_role(auth.uid(), 'admin')
);

-- Allow admins to insert org (for onboarding)
CREATE POLICY "Authenticated can create org"
ON public.organizations FOR INSERT TO authenticated
WITH CHECK (true);

-- Allow admins to insert roles (for onboarding)
CREATE POLICY "Admins can insert roles"
ON public.user_roles FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin')
);
