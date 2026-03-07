
-- Track add-on purchases per organization (extra users, locations)
CREATE TABLE public.subscription_addons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  addon_type text NOT NULL CHECK (addon_type IN ('add_user', 'add_location')),
  stripe_subscription_id text,
  stripe_price_id text,
  quantity integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'canceled', 'past_due')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Index for fast org lookups
CREATE INDEX idx_subscription_addons_org ON public.subscription_addons(organization_id);
CREATE INDEX idx_subscription_addons_user ON public.subscription_addons(user_id);

-- RLS
ALTER TABLE public.subscription_addons ENABLE ROW LEVEL SECURITY;

-- Org members can read their org's add-ons
CREATE POLICY "Org members can read addons"
  ON public.subscription_addons FOR SELECT
  TO authenticated
  USING (organization_id = get_user_org_id(auth.uid()));

-- Admins can manage add-ons
CREATE POLICY "Admins can insert addons"
  ON public.subscription_addons FOR INSERT
  TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update addons"
  ON public.subscription_addons FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'));

-- Add a last_stripe_sync column to profiles for tracking nightly sync
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_stripe_sync timestamptz;
