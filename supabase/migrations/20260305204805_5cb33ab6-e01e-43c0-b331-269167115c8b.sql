
-- Enable pgcrypto for gen_random_bytes
CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;

-- Create calendar sync tokens table for ICS feed URLs
CREATE TABLE public.calendar_sync_tokens (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  token TEXT NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(32), 'hex'),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE public.calendar_sync_tokens ENABLE ROW LEVEL SECURITY;

-- Users can read their own tokens
CREATE POLICY "Users can read own sync tokens"
  ON public.calendar_sync_tokens
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can insert their own tokens
CREATE POLICY "Users can insert own sync tokens"
  ON public.calendar_sync_tokens
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own tokens
CREATE POLICY "Users can update own sync tokens"
  ON public.calendar_sync_tokens
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can delete their own tokens
CREATE POLICY "Users can delete own sync tokens"
  ON public.calendar_sync_tokens
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Allow anonymous read for the ICS feed endpoint (token-based auth)
CREATE POLICY "Anyone can read active tokens for feed verification"
  ON public.calendar_sync_tokens
  FOR SELECT
  TO anon
  USING (is_active = true);
