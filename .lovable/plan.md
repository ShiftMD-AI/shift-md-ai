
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

## Phase 4 — TODO

1. **Provider invite edge function** — send email invites, link to provider onboarding
2. **Wire ClinicSettings** — use `useTeamRules` hook instead of mock data
3. **Wire ProviderOnboarding** — accept invite, create account, link to staff record
4. **Clinic config hooks** — load/save shifts, coverage, pay periods from `clinic_config`
