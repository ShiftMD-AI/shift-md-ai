
## Phase 1 — COMPLETED

### Database tables created:
- `organizations` — multi-tenant clinic scoping
- `user_roles` — admin/provider roles with `app_role` enum, linked to org
- `staff_members` — full staff records with leave banks, rotation patterns, org scoping
- `schedule_assignments` — per-day/shift assignments linked to staff and org

### Security:
- `has_role()` security definer function for RLS without recursion
- `get_user_org_id()` helper for org-scoped access
- RLS policies: org members read, admins write

### Code refactored:
- `useOrganization` hook — fetches user's org and role from `user_roles`
- `useStaffMembers` hook — fetches from DB (mock for demo users)
- `useScheduleAssignments` / `useSaveSchedule` / `useAssignStaff` hooks
- StaffRoster page — uses `useStaffMembers` hook
- Schedule page — uses `useStaffMembers` and `useLeaveRequests` hooks

---

## Phase 2 — COMPLETED

### Database tables created:
- `shift_swaps` — with `swap_status` enum (proposed/countered/agreed/pending_admin/approved/denied)
- `leave_requests` — with `leave_type` enum (PTO/Sick/CME) and `leave_status` enum (pending/approved/denied)

### Code refactored:
- `useShiftSwaps` / `useUpdateSwapStatus` / `useCreateSwap` hooks
- `useLeaveRequests` / `useCreateLeaveRequest` / `useUpdateLeaveStatus` hooks
- ShiftSwaps page — uses `useShiftSwaps` hook
- Schedule page — uses `useLeaveRequests` hook for assign dialog filtering

---

## Phase 3 — COMPLETED

### Database tables created:
- `team_rules` — org-scoped scheduling rules with RLS
- `clinic_config` — shifts, coverage, pay periods, clinic info (JSONB config per type/location)

### Notification triggers:
- `notify_on_swap_insert` — notifies swap recipient
- `notify_on_leave_status_change` — notifies staff on approve/deny
- `notify_on_schedule_publish` — notifies all assigned staff
- `notify_on_leave_request_insert` — notifies admins on new leave request

### Admin onboarding wired:
- Creates organization, admin role, staff records, clinic config, and team rules on launch
- ProtectedRoute redirects users without an org to `/onboarding/admin`
- Signup now shows email verification message instead of auto-login

### Code created:
- `useTeamRules` / `useCreateTeamRule` / `useUpdateTeamRule` / `useDeleteTeamRule` hooks

---

## Phase 4 — COMPLETED

### 1. Provider invite edge function ✅
- `provider-invite` edge function with 3 actions: `create`, `validate`, `complete`
- Generates invite tokens, validates them, and links provider accounts to staff records
- Saves shift preferences and blackout dates during onboarding
- Creates `provider` role in `user_roles` table

### 2. ClinicSettings wired to DB ✅
- Team Rules tab now uses `useTeamRules` / `useCreateTeamRule` / `useUpdateTeamRule` / `useDeleteTeamRule` hooks
- Add/delete/toggle operations persist to database immediately
- No more mock data imports for team rules

### 3. ProviderOnboarding wired ✅
- Reads invite token from URL (`?token=...`)
- Validates token via edge function → displays clinic name, provider info
- Creates auth account on completion
- Links user_id to staff_members record via edge function

### 4. Clinic config hooks ✅
- `useClinicConfig.ts` — hooks for shifts, coverage, pay periods, clinic info
- `useShiftConfigs()`, `useCoverageRules()`, `usePayPeriodConfig()`, `useClinicInfo()`
- `useSaveClinicConfig()` mutation for updating any config type

### 5. AI Schedule Generation ✅
- `generate-schedule` edge function uses Lovable AI (Gemini Flash) with tool calling
- Fetches staff, availability, leaves, team rules from DB
- Returns structured schedule assignments via tool calling
- `useGenerateSchedule` hook wraps the edge function call
- Schedule page `handleGenerate` now calls AI instead of `buildMockSchedule()`

### 6. Dynamic Getting Started Checklist ✅
- Checks clinic_config, staff_members, schedule_assignments, schedule_publications
- Items marked done/pending based on actual DB state

### 7. GenerateScheduleDialog wired to DB ✅
- Uses `useTeamRules` hook instead of `defaultTeamRules` from mockData
- Active team rules count shown dynamically

---

## Remaining items before launch

### Stripe payment links
- Current links are test mode (`buy.stripe.com/test_*`)
- Need live mode Stripe payment links from the user

### Email delivery for notifications/invites
- DB triggers create notification rows but no outbound email service
- Provider invites return URLs but don't send emails yet
- Needs transactional email integration (e.g., Resend)
