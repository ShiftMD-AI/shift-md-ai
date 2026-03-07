

## Launch Readiness Assessment

### What works today
- Authentication: login, signup, email verification, Google/Apple OAuth, demo account, password reset
- Admin onboarding: multi-step wizard creates org, roles, staff, clinic config, team rules
- Subscription: Stripe payment links, webhook mapping, nightly sync, trial/active/expired gating, add-on tracking
- Schedule page: month/week navigation, quick-assign, save draft, publish, coverage gap detection
- Staff roster, shift swaps, leave requests — all wired to DB with RLS
- Notifications: DB triggers for swaps, leave, schedule publish
- Plan limits: gates staff/location additions based on tier + add-ons

### Blockers — must fix before launch

1. **Schedule generation uses mock data, not AI or real logic.** `handleGenerate` calls `buildMockSchedule()` which returns random/hardcoded assignments. A real admin clicking "Generate" gets fake data — this is the core product feature and it does nothing real.

2. **Provider onboarding is completely hardcoded.** `ProviderOnboarding.tsx` has `CLINIC_NAME = "Valley Urgent Care"`, `PROVIDER_NAME = "Mike Torres"`, etc. There is no invite system — Phase 4 item #1 (provider invite edge function) and #3 (wire provider onboarding) are unfinished.

3. **ClinicSettings uses mock data for team rules.** Phase 4 item #2 — imports `defaultTeamRules` from mockData instead of using `useTeamRules` hook.

4. **Clinic config hooks not built.** Phase 4 item #4 — shifts, coverage, pay periods are not loaded/saved from the `clinic_config` table.

5. **Getting Started checklist is static.** Items are hardcoded `done: true/false` — not driven by actual completion state from the database.

6. **Stripe payment links use test mode URLs.** The `stripePaymentLinks` in `stripePlans.ts` are `buy.stripe.com/test_*` — need live mode links before real customers can pay.

7. **No email delivery for invites/notifications.** DB triggers create notification rows but there's no edge function or integration that actually sends emails.

### Summary

**Not launchable yet.** The four Phase 4 TODO items are all incomplete, and the core "Generate Schedule" feature produces mock output. The critical path to launch:

1. Wire real schedule generation (AI or constraint-based) to replace `buildMockSchedule()`
2. Build provider invite flow (edge function sends email, provider onboarding reads invite token)
3. Wire ClinicSettings and clinic config to DB
4. Switch Stripe payment links from test to live mode
5. Add email delivery for notifications

Would you like me to plan implementation for any of these items?

