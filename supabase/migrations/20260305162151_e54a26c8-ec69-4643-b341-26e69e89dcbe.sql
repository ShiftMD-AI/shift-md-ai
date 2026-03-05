
-- Create enums for subscription status and plan tier
CREATE TYPE public.subscription_status AS ENUM ('trialing', 'active', 'past_due', 'canceled', 'none');
CREATE TYPE public.plan_tier AS ENUM ('small', 'growing', 'mid', 'large', 'enterprise');

-- Add subscription fields to profiles table
ALTER TABLE public.profiles
  ADD COLUMN subscription_status public.subscription_status NOT NULL DEFAULT 'none',
  ADD COLUMN plan_tier public.plan_tier,
  ADD COLUMN trial_started_at timestamptz,
  ADD COLUMN trial_ends_at timestamptz;

-- Update the demo user profile to have active subscription so they bypass the gate
UPDATE public.profiles
  SET subscription_status = 'active'
  WHERE is_demo = true;
