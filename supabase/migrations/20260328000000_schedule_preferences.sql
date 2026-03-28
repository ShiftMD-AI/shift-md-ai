-- Schedule preferences: stores learned admin patterns from manual edits and feedback
CREATE TABLE IF NOT EXISTS schedule_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  preference_type text NOT NULL,       -- 'staff_shift_preference', 'staff_shift_avoidance', 'feedback'
  description text NOT NULL,           -- natural language description for the AI prompt
  source text NOT NULL DEFAULT 'manual_edit',  -- 'manual_edit', 'feedback'
  staff_member_id uuid,
  shift text,                          -- e.g. 'Morning', 'Evening'
  day_of_week int,                     -- 0=Sun..6=Sat
  weight real NOT NULL DEFAULT 1.0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Dedup manual edits: same staff + shift + day + type = one preference
CREATE UNIQUE INDEX idx_schedule_preferences_dedup
  ON schedule_preferences (organization_id, staff_member_id, shift, day_of_week, preference_type)
  WHERE active = true AND source = 'manual_edit';

-- Fast org-scoped lookups
CREATE INDEX idx_schedule_preferences_org
  ON schedule_preferences (organization_id) WHERE active = true;

-- RLS
ALTER TABLE schedule_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_read_preferences"
  ON schedule_preferences FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "authenticated_manage_preferences"
  ON schedule_preferences FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);
