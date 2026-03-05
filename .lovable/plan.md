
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

## Phase 3 — TODO

1. **Admin onboarding** — wire org creation + admin role assignment
2. **Provider invite flow** — admin invites by email
3. **Team rules persistence** — `team_rules` table
4. **Real notification triggers** — on schedule publish, swap proposed, etc.
5. **Email verification** — enforce on signup
