// ============================================================
// ShiftMD — Shared types & mock data
// ============================================================

// ---------- Enums / Literals ----------
export type Role = "MD" | "PA" | "NP" | "MA" | "Front Desk";
export type EmploymentType = "FT" | "PT";
export type ShiftType = "Morning" | "Mid" | "Evening" | "On-Call";
export type LeaveType = "PTO" | "Sick" | "CME";
export type PayPeriodCadence = "biweekly" | "9-day" | "monthly";

export type RotationFrequency = 2 | 3 | 4 | 5 | "custom";

// ---------- Staff ----------
export interface StaffMember {
  id: string;
  name: string;
  role: Role;
  type: EmploymentType;
  monthlyHours: number;
  seniority: number;
  email: string;
  initials: string;
  onCallEligible: boolean;
  hourlyRate?: number;
  userId?: string | null;
  locations?: string[];
  rotationPattern?: {
    frequency: RotationFrequency;
    blockFridayBefore: boolean;
    blockMondayTuesdayAfter: boolean;
  };
  leaveBank: {
    pto: { total: number; used: number };
    sick: { total: number; used: number };
    cme: { total: number; used: number };
  };
  availabilityStatus: "submitted" | "pending";
  submittedDate?: string;
}

// ---------- Schedule ----------
export interface ShiftAssignment {
  staffId: string;
  staffName: string;
  role: Role;
  location?: string;
}

export interface ScheduleCell {
  day: number;
  shift: ShiftType;
  assignments: ShiftAssignment[];
  required: number;
}

// ---------- Pay Periods ----------
export interface PayPeriod {
  id: string;
  startDay: number;
  endDay: number;
  index: number; // 0-based for alternating shading
}

// ---------- On-Call Tracking ----------
export interface OnCallSummary {
  staffId: string;
  staffName: string;
  thisPayPeriod: number;
  yearToDate: number;
}

// ---------- Leave Request ----------
export interface LeaveRequest {
  id: string;
  staffId: string;
  staffName: string;
  leaveType: LeaveType;
  startDay: number;
  endDay: number;
  status: "approved" | "pending" | "denied";
}

// ============================================================
// MOCK DATA
// ============================================================

export const staffMembers: StaffMember[] = [
  {
    id: "1", name: "Dr. Sarah Chen", role: "MD", type: "FT", monthlyHours: 160,
    seniority: 5, email: "sarah.chen@clinic.com", initials: "SC", onCallEligible: true, hourlyRate: 125,
    rotationPattern: { frequency: 5, blockFridayBefore: true, blockMondayTuesdayAfter: true },
    leaveBank: { pto: { total: 20, used: 4 }, sick: { total: 10, used: 1 }, cme: { total: 5, used: 2 } },
    availabilityStatus: "submitted", submittedDate: "Feb 20",
  },
  {
    id: "2", name: "Dr. James Adams", role: "MD", type: "FT", monthlyHours: 160,
    seniority: 8, email: "james.adams@clinic.com", initials: "JA", onCallEligible: true, hourlyRate: 135,
    rotationPattern: { frequency: 4, blockFridayBefore: false, blockMondayTuesdayAfter: true },
    leaveBank: { pto: { total: 25, used: 10 }, sick: { total: 10, used: 0 }, cme: { total: 5, used: 5 } },
    availabilityStatus: "submitted", submittedDate: "Feb 18",
  },
  {
    id: "3", name: "PA Mike Torres", role: "PA", type: "FT", monthlyHours: 140,
    seniority: 3, email: "mike.torres@clinic.com", initials: "MT", onCallEligible: true, hourlyRate: 75,
    leaveBank: { pto: { total: 15, used: 3 }, sick: { total: 10, used: 2 }, cme: { total: 3, used: 0 } },
    availabilityStatus: "pending",
  },
  {
    id: "4", name: "PA Lisa White", role: "PA", type: "PT", monthlyHours: 80,
    seniority: 2, email: "lisa.white@clinic.com", initials: "LW", onCallEligible: true, hourlyRate: 70,
    leaveBank: { pto: { total: 10, used: 8 }, sick: { total: 5, used: 1 }, cme: { total: 2, used: 1 } },
    availabilityStatus: "submitted", submittedDate: "Feb 22",
  },
  {
    id: "5", name: "NP Andrea Bell", role: "NP", type: "FT", monthlyHours: 160,
    seniority: 4, email: "andrea.bell@clinic.com", initials: "AB", onCallEligible: true, hourlyRate: 80,
    rotationPattern: { frequency: 3, blockFridayBefore: true, blockMondayTuesdayAfter: false },
    leaveBank: { pto: { total: 18, used: 6 }, sick: { total: 10, used: 3 }, cme: { total: 5, used: 1 } },
    availabilityStatus: "submitted", submittedDate: "Feb 21",
  },
  {
    id: "6", name: "MA Jessica Park", role: "MA", type: "FT", monthlyHours: 160,
    seniority: 4, email: "jessica.park@clinic.com", initials: "JP", onCallEligible: false, hourlyRate: 22,
    leaveBank: { pto: { total: 15, used: 2 }, sick: { total: 10, used: 0 }, cme: { total: 0, used: 0 } },
    availabilityStatus: "submitted", submittedDate: "Feb 19",
  },
  {
    id: "7", name: "MA David Kim", role: "MA", type: "FT", monthlyHours: 160,
    seniority: 1, email: "david.kim@clinic.com", initials: "DK", onCallEligible: false, hourlyRate: 20,
    leaveBank: { pto: { total: 15, used: 12 }, sick: { total: 10, used: 4 }, cme: { total: 0, used: 0 } },
    availabilityStatus: "pending",
  },
  {
    id: "8", name: "Rachel Green", role: "Front Desk", type: "FT", monthlyHours: 160,
    seniority: 6, email: "rachel.green@clinic.com", initials: "RG", onCallEligible: false, hourlyRate: 18,
    leaveBank: { pto: { total: 15, used: 5 }, sick: { total: 10, used: 2 }, cme: { total: 0, used: 0 } },
    availabilityStatus: "submitted", submittedDate: "Feb 21",
  },
  {
    id: "9", name: "Tom Harris", role: "Front Desk", type: "PT", monthlyHours: 80,
    seniority: 1, email: "tom.harris@clinic.com", initials: "TH", onCallEligible: false, hourlyRate: 16,
    leaveBank: { pto: { total: 8, used: 7 }, sick: { total: 5, used: 3 }, cme: { total: 0, used: 0 } },
    availabilityStatus: "pending",
  },
];

// ---------- Helper: Shift duration in hours ----------
export const shiftDurationHours: Record<ShiftType, number> = {
  Morning: 8,
  Mid: 12,
  Evening: 8,
  "On-Call": 8,
};

// Shift start/end in 24h format (hours since midnight)
export const shiftHourRanges: Record<ShiftType, { start: number; end: number }> = {
  Morning: { start: 8, end: 16 },   // 8 AM – 4 PM
  Mid: { start: 12, end: 24 },      // 12 PM – 12 AM
  Evening: { start: 16, end: 24 },   // 4 PM – 12 AM
  "On-Call": { start: 22, end: 30 }, // 10 PM – 6 AM (next day)
};

// Compute non-overlapping hours a provider can work on a given shift,
// given their existing shifts that day. Returns { availableStart, availableEnd, hours }
// or null if fully overlapped.
export function getAvailableHours(
  targetShift: ShiftType,
  myShiftsOnDay: ShiftType[],
): { availableStart: number; availableEnd: number; hours: number; isPartial: boolean } | null {
  const target = shiftHourRanges[targetShift];
  let start = target.start;
  let end = target.end;

  for (const myShift of myShiftsOnDay) {
    const my = shiftHourRanges[myShift];
    // Check overlap
    if (my.start < end && my.end > start) {
      // There is overlap — trim the available range
      if (my.start <= start && my.end >= end) {
        // Fully covered by existing shift
        return null;
      }
      if (my.start <= start) {
        // Overlap at the beginning — push start forward
        start = Math.max(start, my.end);
      } else if (my.end >= end) {
        // Overlap at the end — pull end back
        end = Math.min(end, my.start);
      }
      // If overlap is in the middle, take the larger remaining chunk
      else {
        const beforeChunk = my.start - start;
        const afterChunk = end - my.end;
        if (beforeChunk >= afterChunk) {
          end = my.start;
        } else {
          start = my.end;
        }
      }
    }
  }

  const hours = end - start;
  if (hours <= 0) return null;

  return {
    availableStart: start,
    availableEnd: end,
    hours,
    isPartial: hours < (target.end - target.start),
  };
}

// Format hour (24h) to display string like "8 AM", "4 PM", "12 AM"
export function formatHour(h: number): string {
  const normalized = h % 24;
  if (normalized === 0 || normalized === 24) return "12 AM";
  if (normalized === 12) return "12 PM";
  if (normalized < 12) return `${normalized} AM`;
  return `${normalized - 12} PM`;
}

// ---------- Helper: Role colors ----------
export const roleColorMap: Record<Role, string> = {
  MD: "text-role-md bg-role-md/10",
  PA: "text-role-pa bg-role-pa/10",
  NP: "text-role-np bg-role-np/10",
  MA: "text-role-ma bg-role-ma/10",
  "Front Desk": "text-role-frontdesk bg-role-frontdesk/10",
};

export const roleBadgeMap: Record<Role, string> = {
  MD: "bg-role-md text-primary-foreground",
  PA: "bg-role-pa text-secondary-foreground",
  NP: "bg-role-np text-primary-foreground",
  MA: "bg-role-ma text-primary-foreground",
  "Front Desk": "bg-role-frontdesk text-primary-foreground",
};

export const shiftColorMap: Record<ShiftType, string> = {
  Morning: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  Mid: "bg-sky-500/15 text-sky-700 dark:text-sky-400",
  Evening: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-400",
  "On-Call": "bg-rose-500/15 text-rose-700 dark:text-rose-400",
};

// ---------- Pay Period Config ----------
export const payPeriodConfig: { cadence: PayPeriodCadence } = { cadence: "biweekly" };

export function generatePayPeriods(daysInMonth: number): PayPeriod[] {
  // Biweekly: 1-14, 15-end
  return [
    { id: "pp-1", startDay: 1, endDay: 14, index: 0 },
    { id: "pp-2", startDay: 15, endDay: daysInMonth, index: 1 },
  ];
}

// ---------- Schedule Builder ----------
export const shiftTypes: ShiftType[] = ["Morning", "Mid", "Evening", "On-Call"];
export const dayShiftTypes: ShiftType[] = ["Morning", "Mid", "Evening"];

const DAYS_IN_MARCH = 31;
const FIRST_DOW = 0; // Sunday

export function getDayOfWeek(day: number): number {
  return (FIRST_DOW + day - 1) % 7;
}

export function isWeekend(day: number): boolean {
  const dow = getDayOfWeek(day);
  return dow === 0 || dow === 6;
}

export const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const dayNamesShort = ["S", "M", "T", "W", "T", "F", "S"];
export const daysInMonth = DAYS_IN_MARCH;
export const firstDayOfWeek = FIRST_DOW;

export function buildMockSchedule(): Record<string, ShiftAssignment[]> {
  const schedule: Record<string, ShiftAssignment[]> = {};
  const eligible = staffMembers.filter((s) => ["MD", "PA", "NP"].includes(s.role));
  const support = staffMembers.filter((s) => ["MA", "Front Desk"].includes(s.role));
  const locNames = clinicLocations.map((l) => l.name);

  for (let day = 1; day <= DAYS_IN_MARCH; day++) {
    // Assign a primary location per day (rotates through locations)
    const dayLoc = locNames[day % locNames.length];

    // Day shifts
    for (const shift of dayShiftTypes) {
      const key = `${day}-${shift}`;
      const required = shift === "Mid" ? 2 : 3;
      // Open shifts — gaps where coverage is needed
      // Includes days where selfId=1 is NOT on that shift so they can demo "Pick Up"
      const isGap =
        (day === 3 && shift === "Evening") ||
        (day === 8 && shift === "Morning") ||
        (day === 10 && shift === "Evening") ||
        (day === 14 && shift === "Mid") ||
        (day === 15 && shift === "Morning") ||
        (day === 19 && shift === "Evening") ||
        (day === 22 && shift === "Mid") ||
        (day === 25 && shift === "Morning") ||
        (day === 28 && shift === "Evening");
      const count = isGap ? Math.max(0, required - 1) : required;

      const assignments: ShiftAssignment[] = [];
      // For gap shifts, exclude selfId=1 so they can demo "Pick Up"
      const excludeSelf = isGap && [8, 10, 14, 19, 25, 28].includes(day);
      for (let i = 0; i < count; i++) {
        const pool = i < 2 ? eligible : support;
        let idx = (day + i + shiftTypes.indexOf(shift)) % pool.length;
        let member = pool[idx];
        // Skip self on designated gap shifts
        if (excludeSelf && member.id === "1") {
          member = pool[(idx + 1) % pool.length];
        }
        const loc = i === 0 ? dayLoc : locNames[(day + i) % locNames.length];
        assignments.push({ staffId: member.id, staffName: member.name, role: member.role, location: loc });
      }
      schedule[key] = assignments;
    }

    // On-call — assign to 1 eligible provider
    const onCallProvider = eligible[(day * 3) % eligible.length];
    schedule[`${day}-On-Call`] = [{ staffId: onCallProvider.id, staffName: onCallProvider.name, role: onCallProvider.role, location: dayLoc }];
  }

  return schedule;
}

// ---------- On-Call Summaries ----------
export function buildOnCallSummaries(schedule: Record<string, ShiftAssignment[]>): OnCallSummary[] {
  const counts: Record<string, { name: string; count: number }> = {};
  for (let day = 1; day <= DAYS_IN_MARCH; day++) {
    const assignments = schedule[`${day}-On-Call`] || [];
    for (const a of assignments) {
      if (!counts[a.staffId]) counts[a.staffId] = { name: a.staffName, count: 0 };
      counts[a.staffId].count++;
    }
  }
  return Object.entries(counts).map(([id, { name, count }]) => ({
    staffId: id,
    staffName: name,
    thisPayPeriod: Math.ceil(count / 2),
    yearToDate: count + Math.floor(Math.random() * 8),
  }));
}

// ---------- Leave Requests (mock) ----------
export const leaveRequests: LeaveRequest[] = [
  { id: "lr-1", staffId: "1", staffName: "Dr. Sarah Chen", leaveType: "PTO", startDay: 10, endDay: 12, status: "approved" },
  { id: "lr-2", staffId: "4", staffName: "PA Lisa White", leaveType: "CME", startDay: 20, endDay: 21, status: "approved" },
  { id: "lr-3", staffId: "7", staffName: "MA David Kim", leaveType: "Sick", startDay: 5, endDay: 5, status: "pending" },
  { id: "lr-4", staffId: "2", staffName: "Dr. James Adams", leaveType: "PTO", startDay: 25, endDay: 28, status: "pending" },
];

// ---------- Rotation pattern calculator ----------
export function calculateWorkingWeekends(
  frequency: RotationFrequency,
  startMonth: number, // 0-based
  numMonths: number
): { month: number; weekendDays: number[] }[] {
  if (frequency === "custom") return [];
  const results: { month: number; weekendDays: number[] }[] = [];
  let weekendCounter = 0;

  for (let m = startMonth; m < startMonth + numMonths; m++) {
    const weekendDays: number[] = [];
    // Simplified: every Nth weekend of the rolling period
    for (let day = 1; day <= 31; day++) {
      const dow = (new Date(2026, m % 12, day).getDay());
      if (dow === 6) { // Saturday
        weekendCounter++;
        if (weekendCounter % (frequency as number) === 0) {
          weekendDays.push(day);
          if (day + 1 <= 31) weekendDays.push(day + 1); // Sunday
        }
      }
    }
    results.push({ month: m % 12, weekendDays });
  }
  return results;
}

// ---------- AI Prefill Availability ----------
export function prefillAvailability(staff: StaffMember): { available: number[]; blackout: number[] } {
  const available: number[] = [];
  const blackout: number[] = [];

  // Get rotation working weekends
  const rotFreq = staff.rotationPattern?.frequency;
  const workingWeekendDays = new Set<number>();
  if (rotFreq && rotFreq !== "custom") {
    let weekendCount = 0;
    for (let day = 1; day <= DAYS_IN_MARCH; day++) {
      const dow = getDayOfWeek(day);
      if (dow === 6) { // Saturday
        weekendCount++;
        if (weekendCount % (rotFreq as number) === 0) {
          workingWeekendDays.add(day);
          if (day + 1 <= DAYS_IN_MARCH) workingWeekendDays.add(day + 1);
        }
      }
    }
  }

  // Get approved leave days
  const leaveDays = new Set<number>();
  const staffLeaves = leaveRequests.filter((lr) => lr.staffId === staff.id && lr.status === "approved");
  for (const lr of staffLeaves) {
    for (let d = lr.startDay; d <= lr.endDay; d++) leaveDays.add(d);
  }

  // Block days around working weekends
  const blockedDays = new Set<number>();
  if (staff.rotationPattern) {
    for (const wd of workingWeekendDays) {
      const dow = getDayOfWeek(wd);
      if (dow === 6 && staff.rotationPattern.blockFridayBefore) {
        blockedDays.add(wd - 1); // Friday before
      }
      if (dow === 0) {
        if (staff.rotationPattern.blockMondayTuesdayAfter) {
          if (wd + 1 <= DAYS_IN_MARCH) blockedDays.add(wd + 1); // Monday
          if (wd + 2 <= DAYS_IN_MARCH) blockedDays.add(wd + 2); // Tuesday
        }
      }
    }
  }

  for (let day = 1; day <= DAYS_IN_MARCH; day++) {
    const dow = getDayOfWeek(day);
    const weekend = dow === 0 || dow === 6;

    if (leaveDays.has(day) || blockedDays.has(day)) {
      blackout.push(day);
    } else if (weekend && !workingWeekendDays.has(day)) {
      blackout.push(day); // non-working weekends are blackout
    } else {
      available.push(day);
    }
  }

  return { available, blackout };
}

// ---------- Swap Requests ----------
export type SwapStatus = "proposed" | "countered" | "agreed" | "pending_admin" | "approved" | "denied";

export interface SwapShift {
  date: string;
  shift: ShiftType;
}

export interface SwapRequest {
  id: number;
  proposerId: string;
  proposerName: string;
  proposerRole: Role;
  recipientId?: string;
  recipientName?: string;
  recipientRole?: Role;
  offering: SwapShift;          // shift the proposer wants to give away
  requesting?: SwapShift;       // shift they want in return (undefined = one-sided / open)
  counterOffer?: SwapShift;     // counter from recipient
  reason: string;
  status: SwapStatus;
  createdAt: string;
  agreedAt?: string;
  adminNote?: string;
}

export const swapRequests: SwapRequest[] = [
  {
    id: 1,
    proposerId: "3", proposerName: "PA Mike Torres", proposerRole: "PA",
    recipientId: "4", recipientName: "PA Lisa White", recipientRole: "PA",
    offering: { date: "Mar 15", shift: "Morning" },
    requesting: { date: "Mar 17", shift: "Morning" },
    reason: "Family event on the 15th",
    status: "pending_admin",
    createdAt: "2 days ago",
    agreedAt: "1 day ago",
  },
  {
    id: 2,
    proposerId: "7", proposerName: "MA David Kim", proposerRole: "MA",
    recipientId: "6", recipientName: "MA Jessica Park", recipientRole: "MA",
    offering: { date: "Mar 22", shift: "Evening" },
    reason: "Class conflict",
    status: "countered",
    counterOffer: { date: "Mar 24", shift: "Evening" },
    createdAt: "3 days ago",
  },
  {
    id: 3,
    proposerId: "8", proposerName: "Rachel Green", proposerRole: "Front Desk",
    offering: { date: "Mar 8", shift: "Morning" },
    reason: "Doctor appointment",
    status: "proposed",
    createdAt: "1 day ago",
  },
  {
    id: 4,
    proposerId: "1", proposerName: "Dr. Sarah Chen", proposerRole: "MD",
    recipientId: "2", recipientName: "Dr. James Adams", recipientRole: "MD",
    offering: { date: "Mar 18", shift: "On-Call" },
    requesting: { date: "Mar 25", shift: "On-Call" },
    reason: "Conference travel",
    status: "approved",
    createdAt: "5 days ago",
    agreedAt: "4 days ago",
  },
];

// ---------- Team Rules ----------
export interface TeamRule {
  id: string;
  name: string;
  description: string;
  active: boolean;
  badgeLabel?: string;        // e.g. "First Out" — shown on schedule cells
  badgeColor?: "amber" | "sky" | "rose" | "emerald" | "violet";
  appliesToSchedule?: boolean; // true if this rule creates visible annotations
}

export const defaultTeamRules: TeamRule[] = [
  {
    id: "tr-1",
    name: "First Out — Pre-Call Day",
    description: "The provider scheduled for call the following day is always first out — they get priority to leave early or take the lightest patient load that day.",
    active: true,
    badgeLabel: "First Out",
    badgeColor: "amber",
    appliesToSchedule: true,
  },
  {
    id: "tr-2",
    name: "Max 3 Consecutive Days",
    description: "No provider works more than 3 days in a row without a day off.",
    active: true,
    appliesToSchedule: false,
  },
  {
    id: "tr-3",
    name: "Senior Takes First Patient",
    description: "If only 2 providers are scheduled, the senior provider takes the first patient.",
    active: true,
    badgeLabel: "First Patient",
    badgeColor: "sky",
    appliesToSchedule: true,
  },
  {
    id: "tr-4",
    name: "Post-Call Day Off",
    description: "Providers do not work the day after an overnight call shift.",
    active: true,
    badgeLabel: "Post-Call Off",
    badgeColor: "rose",
    appliesToSchedule: true,
  },
  {
    id: "tr-5",
    name: "Friday PA Coverage",
    description: "At least one PA or NP must be scheduled every Friday morning shift.",
    active: false,
    appliesToSchedule: false,
  },
];

// ---------- Trading Block ----------
export interface TradingBlockItem {
  id: string;
  staffId: string;
  staffName: string;
  role: Role;
  shifts: { day: number; shift: ShiftType; coverage: "full" | "first-half" | "second-half" }[];
  note: string;
  listedAt: string;
  willingToAccept: "anything" | "same-shift" | "specific";
  specificRequest?: string;
  offers: TradingBlockOffer[];
}

export interface TradingBlockOffer {
  id: string;
  fromStaffId: string;
  fromStaffName: string;
  fromRole: Role;
  offerShifts: { day: number; shift: ShiftType; coverage: "full" | "first-half" | "second-half" }[];
  message: string;
  createdAt: string;
}

export const tradingBlock: TradingBlockItem[] = [
  {
    id: "tb-1",
    staffId: "5", staffName: "NP Andrea Bell", role: "NP",
    shifts: [{ day: 18, shift: "On-Call", coverage: "full" }],
    note: "Conference conflict — happy to swap for any weekday shift. Will Zelle $200 💰",
    listedAt: "3 hours ago",
    willingToAccept: "anything",
    offers: [
      { id: "tbo-1", fromStaffId: "3", fromStaffName: "PA Mike Torres", fromRole: "PA", offerShifts: [{ day: 20, shift: "Morning", coverage: "full" }], message: "I'll take your on-call if you want my Friday morning", createdAt: "1 hour ago" },
    ],
  },
  {
    id: "tb-2",
    staffId: "2", staffName: "Dr. James Adams", role: "MD",
    shifts: [{ day: 25, shift: "Evening", coverage: "full" }, { day: 26, shift: "Morning", coverage: "first-half" }],
    note: "Need off for family dinner — prefer a same-week swap. Can give up half of the 26th morning too.",
    listedAt: "1 day ago",
    willingToAccept: "same-shift",
    offers: [],
  },
  {
    id: "tb-3",
    staffId: "6", staffName: "MA Jessica Park", role: "MA",
    shifts: [{ day: 12, shift: "Morning", coverage: "second-half" }],
    note: "Dentist at 11am — only need the second half covered",
    listedAt: "2 days ago",
    willingToAccept: "specific",
    specificRequest: "Second half only (12PM–4PM)",
    offers: [
      { id: "tbo-2", fromStaffId: "7", fromStaffName: "MA David Kim", fromRole: "MA", offerShifts: [{ day: 13, shift: "Evening", coverage: "full" }], message: "I can cover your afternoon — trade for my Thursday evening?", createdAt: "1 day ago" },
      { id: "tbo-3", fromStaffId: "8", fromStaffName: "Rachel Green", fromRole: "Front Desk", offerShifts: [], message: "I can just take the 2nd half, no swap needed", createdAt: "6 hours ago" },
    ],
  },
];

// ---------- Provider Requests (Collaboration) ----------
export interface ProviderRequest {
  id: string;
  staffId: string;
  staffName: string;
  role: Role;
  prompt: string;
  isPublic: boolean;
  upvotes: number;
  upvotedBy: string[];
  createdAt: string;
  status: "open" | "incorporated" | "declined";
}

export const providerRequests: ProviderRequest[] = [
  {
    id: "pr-1", staffId: "1", staffName: "Dr. Sarah Chen", role: "MD",
    prompt: "No evening shifts the week of March 10–14 — conference travel",
    isPublic: true, upvotes: 3, upvotedBy: ["3", "5", "6"],
    createdAt: "2 hours ago", status: "open",
  },
  {
    id: "pr-2", staffId: "3", staffName: "PA Mike Torres", role: "PA",
    prompt: "Prefer morning shifts on Mondays and Wednesdays if possible",
    isPublic: true, upvotes: 1, upvotedBy: ["4"],
    createdAt: "1 day ago", status: "incorporated",
  },
  {
    id: "pr-3", staffId: "5", staffName: "NP Andrea Bell", role: "NP",
    prompt: "Can someone swap my on-call Mar 18? Happy to cover any weekday instead",
    isPublic: true, upvotes: 0, upvotedBy: [],
    createdAt: "3 days ago", status: "open",
  },
  {
    id: "pr-4", staffId: "2", staffName: "Dr. James Adams", role: "MD",
    prompt: "Keep me off Fridays — clinic research day",
    isPublic: false, upvotes: 0, upvotedBy: [],
    createdAt: "4 days ago", status: "open",
  },
];

// ---------- Staff Availability (Admin View) ----------
export interface StaffAvailability {
  staffId: string;
  staffName: string;
  role: Role;
  available: number[];
  blackout: number[];
  submittedDate?: string;
  status: "submitted" | "pending";
  notes?: string;
}

export const staffAvailabilities: StaffAvailability[] = [
  { staffId: "1", staffName: "Dr. Sarah Chen", role: "MD", available: [1,2,3,4,5,8,9,10,16,17,18,19,23,24,25,26,29,30,31], blackout: [6,7,11,12,13,14,15,20,21,22,27,28], submittedDate: "Feb 20", status: "submitted", notes: "Conference Mar 10-12" },
  { staffId: "2", staffName: "Dr. James Adams", role: "MD", available: [1,2,3,4,5,8,9,10,11,12,15,16,17,18,19,22,23,24,29,30], blackout: [6,7,13,14,20,21,25,26,27,28,31], submittedDate: "Feb 18", status: "submitted", notes: "PTO request Mar 25-28" },
  { staffId: "3", staffName: "PA Mike Torres", role: "PA", available: [], blackout: [], status: "pending" },
  { staffId: "4", staffName: "PA Lisa White", role: "PA", available: [1,2,3,4,5,8,9,10,11,12,15,16,17,18,19,22,23,24,25,26,29,30,31], blackout: [6,7,13,14,20,21,27,28], submittedDate: "Feb 22", status: "submitted" },
  { staffId: "5", staffName: "NP Andrea Bell", role: "NP", available: [1,2,3,4,5,8,9,10,11,12,15,16,17,19,22,23,24,25,26,29,30,31], blackout: [6,7,13,14,18,20,21,27,28], submittedDate: "Feb 21", status: "submitted", notes: "Conference on the 18th" },
  { staffId: "6", staffName: "MA Jessica Park", role: "MA", available: [1,2,3,4,5,8,9,10,11,15,16,17,18,19,22,23,24,25,26,29,30,31], blackout: [6,7,12,13,14,20,21,27,28], submittedDate: "Feb 19", status: "submitted" },
  { staffId: "7", staffName: "MA David Kim", role: "MA", available: [], blackout: [], status: "pending" },
  { staffId: "8", staffName: "Rachel Green", role: "Front Desk", available: [1,2,3,4,5,8,9,10,11,12,15,16,17,18,19,22,23,24,25,26,29,30,31], blackout: [6,7,13,14,20,21,27,28], submittedDate: "Feb 21", status: "submitted" },
  { staffId: "9", staffName: "Tom Harris", role: "Front Desk", available: [], blackout: [], status: "pending" },
];

// ---------- Locations ----------
export interface ClinicLocation {
  id: string;
  name: string;
  address: string;
  staffCount: number;
  shiftsToday: number;
  coverageStatus: "full" | "partial" | "gap";
}

export const clinicLocations: ClinicLocation[] = [
  { id: "loc-1", name: "Chandler Urgent Care", address: "3000 S Alma School Rd, Chandler, AZ 85248", staffCount: 12, shiftsToday: 6, coverageStatus: "full" },
  { id: "loc-2", name: "Gilbert Urgent Care", address: "1501 N Gilbert Rd, Gilbert, AZ 85234", staffCount: 9, shiftsToday: 5, coverageStatus: "partial" },
  { id: "loc-3", name: "Scottsdale Urgent Care", address: "7301 E Shea Blvd, Scottsdale, AZ 85260", staffCount: 14, shiftsToday: 7, coverageStatus: "full" },
  { id: "loc-4", name: "Mesa Urgent Care", address: "460 N Mesa Dr, Mesa, AZ 85201", staffCount: 8, shiftsToday: 4, coverageStatus: "gap" },
];

// ---------- Activity Feed ----------
export interface ActivityItem {
  text: string;
  time: string;
  type: "availability" | "schedule" | "swap" | "leave" | "oncall";
}

export const recentActivity: ActivityItem[] = [
  { text: "Dr. Sarah Chen submitted availability for March", time: "2 hours ago", type: "availability" },
  { text: "On-call schedule generated for March 2026", time: "6 hours ago", type: "oncall" },
  { text: "Schedule draft generated for March 2026", time: "1 day ago", type: "schedule" },
  { text: "PA Mike Torres requested shift swap on Mar 15", time: "2 days ago", type: "swap" },
  { text: "PA Lisa White approved for CME leave Mar 20-21", time: "2 days ago", type: "leave" },
  { text: "MA Jessica Park updated blackout dates", time: "3 days ago", type: "availability" },
  { text: "Dr. James Adams requested PTO Mar 25-28", time: "4 days ago", type: "leave" },
];
