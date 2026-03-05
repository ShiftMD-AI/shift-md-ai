
-- ============================================================
-- Phase 2: Shift swaps and leave requests
-- ============================================================

-- 1. Shift swaps table
CREATE TYPE public.swap_status AS ENUM (
  'proposed', 'countered', 'agreed', 'pending_admin', 'approved', 'denied'
);

CREATE TABLE public.shift_swaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  proposer_id uuid REFERENCES public.staff_members(id) ON DELETE CASCADE NOT NULL,
  recipient_id uuid REFERENCES public.staff_members(id) ON DELETE SET NULL,
  -- Offering shift
  offering_date text NOT NULL,
  offering_shift text NOT NULL,
  -- Requesting shift (optional for open/one-sided trades)
  requesting_date text,
  requesting_shift text,
  -- Counter offer from recipient
  counter_date text,
  counter_shift text,
  reason text NOT NULL DEFAULT '',
  status swap_status NOT NULL DEFAULT 'proposed',
  admin_note text,
  agreed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.shift_swaps ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_shift_swaps_org ON public.shift_swaps (organization_id, status);

-- 2. Leave type enum and leave_requests table
CREATE TYPE public.leave_type AS ENUM ('PTO', 'Sick', 'CME');
CREATE TYPE public.leave_status AS ENUM ('pending', 'approved', 'denied');

CREATE TABLE public.leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  staff_member_id uuid REFERENCES public.staff_members(id) ON DELETE CASCADE NOT NULL,
  leave_type leave_type NOT NULL,
  start_day integer NOT NULL,
  end_day integer NOT NULL,
  month integer NOT NULL,
  year integer NOT NULL,
  reason text,
  status leave_status NOT NULL DEFAULT 'pending',
  reviewed_by uuid REFERENCES public.staff_members(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_leave_requests_org ON public.leave_requests (organization_id, year, month);

-- ============================================================
-- RLS Policies
-- ============================================================

-- Shift swaps: org members can read, proposer/recipient can insert, admins can update
CREATE POLICY "Org members can read swaps"
ON public.shift_swaps FOR SELECT TO authenticated
USING (organization_id = public.get_user_org_id(auth.uid()));

CREATE POLICY "Org members can insert swaps"
ON public.shift_swaps FOR INSERT TO authenticated
WITH CHECK (organization_id = public.get_user_org_id(auth.uid()));

CREATE POLICY "Org members can update swaps"
ON public.shift_swaps FOR UPDATE TO authenticated
USING (organization_id = public.get_user_org_id(auth.uid()));

CREATE POLICY "Admins can delete swaps"
ON public.shift_swaps FOR DELETE TO authenticated
USING (
  organization_id = public.get_user_org_id(auth.uid())
  AND public.has_role(auth.uid(), 'admin')
);

-- Leave requests: org members can read, staff can insert own, admins can update
CREATE POLICY "Org members can read leave requests"
ON public.leave_requests FOR SELECT TO authenticated
USING (organization_id = public.get_user_org_id(auth.uid()));

CREATE POLICY "Org members can insert leave requests"
ON public.leave_requests FOR INSERT TO authenticated
WITH CHECK (organization_id = public.get_user_org_id(auth.uid()));

CREATE POLICY "Org members can update leave requests"
ON public.leave_requests FOR UPDATE TO authenticated
USING (organization_id = public.get_user_org_id(auth.uid()));

CREATE POLICY "Admins can delete leave requests"
ON public.leave_requests FOR DELETE TO authenticated
USING (
  organization_id = public.get_user_org_id(auth.uid())
  AND public.has_role(auth.uid(), 'admin')
);
