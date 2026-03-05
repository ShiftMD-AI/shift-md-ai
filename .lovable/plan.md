

## Simplification Plan: Make ShiftMD Dead Simple

After reviewing the full codebase, here's the core problem: **there are too many pages, too many features marked "Beta", and too much UI surface area for what is fundamentally a two-workflow app.** The current structure has 10+ routes, a Dashboard page still on mock data, an Admin Panel duplicating functionality, and multiple views showing the same information differently.

### The two workflows that matter

**Admin**: Collect availability → Generate schedule → Publish it
**Provider**: Submit availability → View my schedule → Request swaps/time off

Everything else is secondary. Here's what I'd change:

---

### 1. Collapse navigation to 3 tabs per role

**Admin**: Schedule | Availability | Settings
**Provider**: My Schedule | My Availability | Requests

Remove: Dashboard (unused, all mock data), Team page (merge into Schedule), Admin Panel (merge into Settings), Staff page (merge into Settings), separate My Profile page (merge into provider settings or header dropdown).

### 2. Remove the Admin/Provider toggle

Replace with **actual role detection** from the `user_roles` table. The app should know who you are and show the right view automatically. No toggle needed — it's confusing and a security concern.

### 3. Kill the Dashboard page

It's 100% mock data and duplicates information already on Schedule and Availability pages. Make Schedule (`/`) the landing page for both roles (it already is — Dashboard is a dead route).

### 4. Simplify the Schedule page

**For admins**: Keep the shift-matrix grid, generate button, and quick-assign. Remove the complex filter bar, pay period toggles, and notification panels that clutter the core workflow. The admin should see: a calendar grid, gaps highlighted in red, and one button to generate/fill.

**For providers**: Keep the clean monthly calendar showing "my shifts." Add a simple tap-to-request-swap or tap-to-request-off interaction directly on the calendar instead of navigating to a separate Swaps page.

### 5. Simplify Availability submission

**For providers**: Show a month grid. Tap a day to toggle available/unavailable/preferred. One "Submit" button at the bottom. Remove the location/shift/notes fields per day — they add complexity most clinics don't need. Keep general notes as a single text area.

**For admins**: Show a summary heatmap of who submitted and who hasn't, with a "Send Reminder" button. That's it.

### 6. Merge Staff management into Settings

Staff roster, clinic locations, coverage rules, and shift definitions all belong in one Settings page with tabs. No need for separate routes.

### 7. Remove beta features that aren't wired up

ShiftBuddyChat (AI chat overlay), CalendarSyncCard, TradingBlockCard, ProviderRequestsCard — these add visual noise without working functionality. Remove them or hide behind a feature flag until they're real.

### 8. Simplify onboarding

Current admin onboarding has too many steps. Reduce to: Clinic name → Invite staff (emails) → Done. Let admins configure rules later in Settings, not during first-time setup.

---

### Technical changes summary

| Action | Files affected |
|--------|---------------|
| Remove Dashboard, AdminPanel, MasterSchedule pages | Delete 3 files, update App.tsx routes |
| Collapse nav to 3 tabs per role | AppLayout.tsx |
| Replace role toggle with DB-driven role | AppLayout.tsx, useOrganization hook |
| Merge Staff into Settings | ClinicSettings.tsx, delete StaffRoster route |
| Remove ShiftBuddyChat, TradingBlockCard, CalendarSyncCard | Delete components, remove from pages |
| Simplify provider Schedule view | ProviderCalendarView.tsx — add inline swap/time-off |
| Simplify provider Availability view | ProviderAvailabilityView.tsx — strip per-day fields |
| Simplify admin Availability view | Availability.tsx — focus on submission tracker + heatmap |
| Streamline onboarding | AdminOnboarding.tsx — reduce to 2 steps |

This is a significant refactor but the result is an app where every screen has one clear purpose and zero dead-end features.

