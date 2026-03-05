

## Assessment: What's needed to make ShiftMD a usable app

After reviewing the codebase, the core issue is clear: **almost everything runs on hardcoded mock data**. The UI is well-built, but there's no real data persistence for the primary workflows. Here's what's missing, grouped by priority:

---

### Priority 1 — Real data instead of mock data

Currently, `src/lib/mockData.ts` (627 lines) provides all staff, schedules, swaps, leave requests, and rules as static arrays. Every page imports directly from it. Nothing is saved to the database.

**What needs to happen:**

1. **Staff/Provider management (database-backed)** — Create a `staff_members` table so admins can actually add, edit, and remove providers. Right now the staff roster is a hardcoded array of 8 people.

2. **Schedule persistence** — Create a `schedules` table (or `schedule_assignments`) so generated schedules are saved, not just held in React state. Currently, refreshing the page loses everything.

3. **Shift swap persistence** — Create a `shift_swaps` table so swap proposals, counters, and admin approvals are stored and visible across sessions.

4. **Leave request persistence** — Create a `leave_requests` table so PTO/Sick/CME requests are tracked in the database with approval workflows.

5. **Team rules & clinic config persistence** — Create tables for coverage rules, shift definitions, and clinic locations so admin settings survive a page refresh.

---

### Priority 2 — Multi-user / multi-tenant support

6. **User-to-staff linking** — Currently `SELF_ID = "1"` is hardcoded. Real users need to be linked to their staff record so the app knows who they are and what role they play.

7. **Role-based access (admin vs provider)** — The admin/provider toggle is a UI switch, not tied to actual permissions. Need a `user_roles` table so the app enforces who can generate schedules, approve swaps, etc.

8. **Clinic/organization scoping** — All data needs to be scoped to an organization so multiple clinics can use the app independently.

---

### Priority 3 — Core workflow gaps

9. **Email verification on signup** — Login currently assumes auto-confirm. Real users should verify email before accessing the app.

10. **Invite flow for providers** — Admins need to invite providers by email, not just have them appear from mock data.

11. **Schedule generation with real data** — The "Generate Schedule" dialog needs to pull from real availability data and save results to the database.

12. **Notifications backed by real events** — The notification system exists but needs to fire on actual events (schedule published, swap proposed, etc.).

---

### Recommended approach

Given the scope, I'd suggest tackling this incrementally:

- **Phase 1**: Database tables for staff, schedules, and user-role linking. Refactor Schedule and StaffRoster pages to read/write from the database instead of mock data.
- **Phase 2**: Shift swaps and leave requests persistence. Invite flow for providers.
- **Phase 3**: Multi-tenant organization support. Real notification triggers.

This is a substantial amount of work. Would you like to start with a specific phase or pick individual items from the list above?

