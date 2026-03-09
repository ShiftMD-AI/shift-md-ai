-- Super admins table
CREATE TABLE public.super_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  email text NOT NULL,
  granted_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.super_admins ENABLE ROW LEVEL SECURITY;

-- Only super admins can read/manage this table
CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.super_admins WHERE user_id = _user_id
  )
$$;

CREATE POLICY "Super admins can read" ON public.super_admins
  FOR SELECT TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can insert" ON public.super_admins
  FOR INSERT TO authenticated
  WITH CHECK (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can delete" ON public.super_admins
  FOR DELETE TO authenticated
  USING (is_super_admin(auth.uid()));

-- Add super admin read bypass to key tables
CREATE POLICY "Super admins can read all orgs" ON public.organizations
  FOR SELECT TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can read all staff" ON public.staff_members
  FOR SELECT TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can read all profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can read all ai_usage" ON public.ai_usage_logs
  FOR SELECT TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can read all user_roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can read all addons" ON public.subscription_addons
  FOR SELECT TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can read all assignments" ON public.schedule_assignments
  FOR SELECT TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can read all swaps" ON public.shift_swaps
  FOR SELECT TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can read all leave" ON public.leave_requests
  FOR SELECT TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can read all clinic_config" ON public.clinic_config
  FOR SELECT TO authenticated
  USING (is_super_admin(auth.uid()));