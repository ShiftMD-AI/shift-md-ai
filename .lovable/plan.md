## What you'll see

### Provider availability view
A new summary chip + progress bar above the calendar:

```text
⏱  64 / 160 hrs picked  ──────●────────────   96 hrs to go
```

- Updates live as the provider clicks days / picks shift types.
- Counts only days marked **available** or **preferred** (not "unavailable").
- Each day contributes hours based on the chosen shift type:
  - Morning / Mid / Evening = **8 h**
  - On-Call = **24 h**
  - "Any shift" (no specific shift picked) = **8 h** default
- If under their minimum, the chip is **orange** with a "X hrs to go" message.
- If at/over, the chip turns **green** with a "Minimum met ✓" badge.
- Submission is still allowed below the minimum — just visually flagged so the admin can follow up.

### Admin Quick-Assign dialog
The "Needs N more shifts" / "N shifts under target" tags become **hours-based**, so admins see exactly where each provider stands as they assign:

- `45 / 160 h · 115 h to go` (orange, under target)
- `152 / 160 h` (green, near/at target)

Sorting weight is unchanged — providers further from their target still rank higher.

## How the target is determined

Pulled from the existing `monthly_hours` field on `staff_members` (already populated, e.g. FT = 160, PT = 80). No schema change needed. The provider's own staff record is matched by `user_id`. In demo mode it falls back to the matching mock staff entry, or 160 if not found.

## Files

**New**
- `src/lib/shiftHours.ts` — single source of truth: `SHIFT_HOURS` map + `hoursForShift(shift?)` helper. Morning/Mid/Evening = 8 h, On-Call = 24 h, default = 8 h.

**Edited**
- `src/components/ProviderAvailabilityView.tsx`
  - Look up the current user's staff record (via `useStaffMembers` → match `userId === user.id`) to get `monthlyHours` (fallback 160).
  - Compute `selectedHours = sum(hoursForShift(e.shift))` over entries where `type` is `available` or `preferred`.
  - Render a new `HoursProgressBanner` (small inline component in the same file) above the existing summary chips, showing `X / Y hrs`, a `Progress` bar, and a "N hrs to go" or "Minimum met" message with orange/green styling.

- `src/pages/Schedule.tsx` (Quick-Assign Dialog only)
  - Replace the shift-count math with hours: `currentHours = currentShifts × 8` (current behaviour treats every assignment as one shift), `targetHours = s.monthlyHours`, `deficitHours = targetHours − currentHours`.
  - Replace the existing `Needs N more shifts` / `N shifts under target` tags with `currentHours / targetHours h · deficitHours h to go` (or `Met` when ≥). Tag color stays consistent with current scheme.

## Technical notes

- No DB migration. `monthly_hours` already exists on `staff_members`.
- No new network calls — `useStaffMembers` is already used elsewhere and cached.
- Counting on the provider side uses entries already in component state; no extra renders cost.
- Strictly UI/derived state — no changes to submission logic, RLS, or edge functions.
