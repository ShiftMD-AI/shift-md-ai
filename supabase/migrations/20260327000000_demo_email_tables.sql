-- Demo leads: stores captured emails from demo users
CREATE TABLE IF NOT EXISTS demo_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  capture_context text,
  demo_actions jsonb DEFAULT '[]'::jsonb,
  captured_at timestamptz DEFAULT now(),
  welcome_sent boolean DEFAULT false,
  converted boolean DEFAULT false,
  converted_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Demo email queue: scheduled follow-up emails
CREATE TABLE IF NOT EXISTS demo_email_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  email_type text NOT NULL,
  scheduled_at timestamptz NOT NULL,
  sent boolean DEFAULT false,
  sent_at timestamptz,
  skipped_reason text,
  created_at timestamptz DEFAULT now(),
  UNIQUE (email, email_type)
);

-- Index for queue processing
CREATE INDEX IF NOT EXISTS idx_demo_email_queue_pending
  ON demo_email_queue (scheduled_at)
  WHERE sent = false;

-- Index for lead lookups
CREATE INDEX IF NOT EXISTS idx_demo_leads_email
  ON demo_leads (email);

-- RLS: only service role can access these tables
ALTER TABLE demo_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE demo_email_queue ENABLE ROW LEVEL SECURITY;

-- No public policies — these are backend-only tables
