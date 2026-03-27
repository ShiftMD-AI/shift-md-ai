// ============================================================
// ShiftMD — Shared constants
// Single source of truth for values duplicated across the app
// ============================================================

import { Sun, Moon, Sunset, Phone } from "lucide-react";
import type { ShiftType, Role, MonthInfo } from "@/lib/types";

// ---------- User identity ----------
// TODO: Replace with auth context / useAuth().staffId when real auth is wired up
export const SELF_ID = "1";

// ---------- Calendar ----------
export const MONTHS: MonthInfo[] = [
  { label: "January", short: "Jan", days: 31 },
  { label: "February", short: "Feb", days: 28 },
  { label: "March", short: "Mar", days: 31 },
  { label: "April", short: "Apr", days: 30 },
  { label: "May", short: "May", days: 31 },
  { label: "June", short: "Jun", days: 30 },
  { label: "July", short: "Jul", days: 31 },
  { label: "August", short: "Aug", days: 31 },
  { label: "September", short: "Sep", days: 30 },
  { label: "October", short: "Oct", days: 31 },
  { label: "November", short: "Nov", days: 30 },
  { label: "December", short: "Dec", days: 31 },
];

export const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DAY_NAMES_SHORT = ["S", "M", "T", "W", "T", "F", "S"];
export const DAY_NAMES_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// ---------- Shift icons (lucide-react) ----------
export const shiftIcons: Record<ShiftType, typeof Sun> = {
  Morning: Sun,
  Mid: Sunset,
  Evening: Moon,
  "On-Call": Phone,
};

// ---------- Shift time labels ----------
export const shiftTimeLabel = (s: ShiftType): string =>
  ({ Morning: "8a – 4p", Mid: "12p – 12a", Evening: "4p – 12a", "On-Call": "10p – 6a" }[s]);

export const shiftTimeFull = (s: ShiftType): string =>
  ({ Morning: "8:00 AM – 4:00 PM", Mid: "12:00 PM – 12:00 AM", Evening: "4:00 PM – 12:00 AM", "On-Call": "10:00 PM – 6:00 AM" }[s]);

// ---------- Shift visual styling ----------
export const shiftColor: Record<ShiftType, { bg: string; icon: string; accent: string; text: string }> = {
  Morning: { bg: "bg-amber-500/8", icon: "text-amber-500 bg-amber-500/15", accent: "border-l-amber-400", text: "text-amber-600" },
  Mid: { bg: "bg-sky-500/8", icon: "text-sky-500 bg-sky-500/15", accent: "border-l-sky-400", text: "text-sky-600" },
  Evening: { bg: "bg-indigo-500/8", icon: "text-indigo-500 bg-indigo-500/15", accent: "border-l-indigo-400", text: "text-indigo-600" },
  "On-Call": { bg: "bg-rose-500/8", icon: "text-rose-500 bg-rose-500/15", accent: "border-l-rose-400", text: "text-rose-600" },
};

// ---------- Staffing requirements ----------
export const getRequired = (shift: ShiftType): number =>
  shift === "Mid" ? 2 : shift === "On-Call" ? 1 : 3;

// ---------- Role colors ----------
export const roleColorMap: Record<Role, string> = {
  MD: "text-role-md bg-role-md/10",
  PA: "text-role-pa bg-role-pa/10",
  NP: "text-role-np bg-role-np/10",
  MA: "text-role-ma bg-role-ma/10",
  "Front Desk": "text-role-frontdesk bg-role-frontdesk/10",
};
