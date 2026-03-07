
-- Create direct_messages table
CREATE TABLE public.direct_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  recipient_id uuid NOT NULL,
  message text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.direct_messages ENABLE ROW LEVEL SECURITY;

-- Users can read messages where they are sender or recipient
CREATE POLICY "Users can read own messages"
  ON public.direct_messages FOR SELECT
  TO authenticated
  USING (
    (auth.uid() = sender_id OR auth.uid() = recipient_id)
    AND organization_id = get_user_org_id(auth.uid())
  );

-- Users can insert messages in their org
CREATE POLICY "Users can send messages"
  ON public.direct_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND organization_id = get_user_org_id(auth.uid())
  );

-- Users can delete own sent messages
CREATE POLICY "Users can delete own messages"
  ON public.direct_messages FOR DELETE
  TO authenticated
  USING (auth.uid() = sender_id);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.direct_messages;

-- Create index for fast lookups
CREATE INDEX idx_direct_messages_participants ON public.direct_messages (organization_id, sender_id, recipient_id);
CREATE INDEX idx_direct_messages_created_at ON public.direct_messages (created_at);

-- Create cleanup function for 24-hour expiry
CREATE OR REPLACE FUNCTION public.cleanup_old_direct_messages()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  DELETE FROM public.direct_messages WHERE created_at < now() - interval '24 hours';
$$;

-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;

-- Enable pg_net extension  
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
