ALTER TABLE public.staff_members ADD COLUMN IF NOT EXISTS invite_token text UNIQUE;
ALTER TABLE public.staff_members ADD COLUMN IF NOT EXISTS invite_status text NOT NULL DEFAULT 'pending';

-- Allow unauthenticated read by invite token via edge function (service role)
-- No RLS change needed since edge functions use service role