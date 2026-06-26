// Shift duration map. Keep in sync with shift definitions used by AI scheduler.
export const SHIFT_HOURS: Record<string, number> = {
  Morning: 8,
  Mid: 8,
  Evening: 8,
  "On-Call": 24,
};

export const DEFAULT_SHIFT_HOURS = 8;

export function hoursForShift(shift?: string | null): number {
  if (!shift) return DEFAULT_SHIFT_HOURS;
  return SHIFT_HOURS[shift] ?? DEFAULT_SHIFT_HOURS;
}
