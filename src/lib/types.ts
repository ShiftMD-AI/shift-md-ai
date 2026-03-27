// ============================================================
// ShiftMD — Shared type definitions
// ============================================================

export type Role = "MD" | "PA" | "NP" | "MA" | "Front Desk";
export type EmploymentType = "FT" | "PT";
export type ShiftType = "Morning" | "Mid" | "Evening" | "On-Call";
export type LeaveType = "PTO" | "Sick" | "CME";
export type PayPeriodCadence = "biweekly" | "9-day" | "monthly";
export type RotationFrequency = 2 | 3 | 4 | 5 | "custom";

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

export interface PayPeriod {
  id: string;
  startDay: number;
  endDay: number;
  index: number;
}

export interface OnCallSummary {
  staffId: string;
  staffName: string;
  thisPayPeriod: number;
  yearToDate: number;
}

export interface LeaveRequest {
  id: string;
  staffId: string;
  staffName: string;
  leaveType: LeaveType;
  startDay: number;
  endDay: number;
  status: "approved" | "pending" | "denied";
}

// Note: Swap, Trading, Provider, and other domain-specific types
// remain in mockData.ts alongside their mock data definitions.

export interface MonthInfo {
  label: string;
  short: string;
  days: number;
}
