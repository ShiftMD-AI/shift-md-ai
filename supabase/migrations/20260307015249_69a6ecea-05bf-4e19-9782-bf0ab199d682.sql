
CREATE TABLE public.user_public_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  public_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.user_public_keys ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can read public keys (needed for encryption)
CREATE POLICY "Authenticated users can read public keys"
  ON public.user_public_keys FOR SELECT
  TO authenticated
  USING (true);

-- Users can insert their own key
CREATE POLICY "Users can insert own public key"
  ON public.user_public_keys FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own key
CREATE POLICY "Users can update own public key"
  ON public.user_public_keys FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);
