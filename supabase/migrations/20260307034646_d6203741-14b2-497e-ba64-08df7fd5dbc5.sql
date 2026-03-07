
-- Create clinic_config table for storing per-org configuration (shifts, coverage, etc.)
CREATE TABLE public.clinic_config (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  config_type TEXT NOT NULL,
  config TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (organization_id, config_type)
);

-- Enable RLS
ALTER TABLE public.clinic_config ENABLE ROW LEVEL SECURITY;

-- Org members can read their config
CREATE POLICY "Org members can read clinic config"
  ON public.clinic_config FOR SELECT
  TO authenticated
  USING (organization_id = get_user_org_id(auth.uid()));

-- Admins can insert config
CREATE POLICY "Admins can insert clinic config"
  ON public.clinic_config FOR INSERT
  TO authenticated
  WITH CHECK (organization_id = get_user_org_id(auth.uid()) AND has_role(auth.uid(), 'admin'));

-- Admins can update config
CREATE POLICY "Admins can update clinic config"
  ON public.clinic_config FOR UPDATE
  TO authenticated
  USING (organization_id = get_user_org_id(auth.uid()) AND has_role(auth.uid(), 'admin'));

-- Admins can delete config
CREATE POLICY "Admins can delete clinic config"
  ON public.clinic_config FOR DELETE
  TO authenticated
  USING (organization_id = get_user_org_id(auth.uid()) AND has_role(auth.uid(), 'admin'));
