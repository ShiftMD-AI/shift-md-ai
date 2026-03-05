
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
- Schedule page — uses `useStaffMembers` hook

---

## Phase 2 — TODO

1. **Shift swap persistence** — `shift_swaps` table
2. **Leave request persistence** — `leave_requests` table  
3. **Provider invite flow** — admin invites by email
4. **Team rules persistence** — `team_rules` table

## Phase 3 — TODO

5. **Multi-tenant org support** — org creation in onboarding
6. **Real notification triggers** — on schedule publish, swap proposed, etc.
7. **Email verification** — enforce on signup
