

## AI Rate Limiting with Usage Tracking

### Doubled Monthly Caps

| Tier | generate-schedule | suggest-availability |
|------|------------------|---------------------|
| small | 10/mo | 20/mo |
| growing | 20/mo | 40/mo |
| mid | 30/mo | 60/mo |
| large | 40/mo | 80/mo |
| enterprise | 100/mo | 200/mo |

(suggest-availability gets 2x the schedule cap since it's lighter and per-provider)

### Implementation

**1. Database migration — `ai_usage_logs` table**
- Columns: `id`, `organization_id`, `function_name` (text), `month` (int), `year` (int), `count` (int, default 0), unique constraint on `(organization_id, function_name, month, year)`
- RLS: org members can read, service role writes (edge functions use service role key)
- No RLS write policies needed since edge functions use service role client

**2. Update `generate-schedule` edge function**
- After auth, look up the org's `plan_tier` from profiles
- Query `ai_usage_logs` for current month count
- If over limit, return 429 with clear message including the cap
- On success, upsert the count (increment)

**3. Update `suggest-availability` edge function**
- Same pattern: auth → get org → check usage → proceed or reject → increment
- Needs to add auth + supabase client (currently missing)

**4. Update `usePlanLimits` hook**
- Add `maxScheduleGenerations` and `maxAvailabilitySuggestions` to the limits object
- Expose these so the UI can show remaining usage

**5. Update `useGenerateSchedule` hook**
- Handle 429 responses gracefully with a toast showing the limit message

