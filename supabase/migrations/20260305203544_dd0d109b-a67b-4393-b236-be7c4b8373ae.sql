
-- Add contact and notification preference fields to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone_number TEXT,
  ADD COLUMN IF NOT EXISTS notification_email BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notification_sms BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS notification_in_app BOOLEAN NOT NULL DEFAULT true;
