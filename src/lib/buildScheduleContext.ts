// ============================================================
// Build AI schedule context string
// Used by ShiftBuddyChat and UnifiedChatPanel
// ============================================================

import { SELF_ID, DAY_NAMES, shiftTimeFull, getRequired } from "@/lib/constants";
import {
  staffMembers, shiftTypes, getDayOfWeek, tradingBlock, leaveRequests,
} from "@/lib/mockData";
import type { ShiftAssignment, ShiftType } from "@/lib/types";

export function buildScheduleContext(schedule: Record<string, ShiftAssignment[]>): string {
  const today = new Date();
  const currentDay = today.getDate();
  const selfStaff = staffMembers.find((s) => s.id === SELF_ID);
  if (!selfStaff) return "";

  const lines: string[] = [];
  lines.push(`Current provider: ${selfStaff.name} (${selfStaff.role}, ${selfStaff.type === "FT" ? "Full-Time" : "Part-Time"})`);
  lines.push(`Today is March ${currentDay}, 2026 (${DAY_NAMES[getDayOfWeek(currentDay)]})`);
  lines.push("");

  // Today's schedule
  lines.push("=== TODAY'S SCHEDULE ===");
  for (const shift of shiftTypes) {
    const assignments = schedule[`${currentDay}-${shift}`] || [];
    const names = assignments.map((a) => `${a.staffName} (${a.role})`).join(", ");
    const isSelfOnShift = assignments.some((a) => a.staffId === SELF_ID);
    lines.push(`${shift} (${shiftTimeFull(shift)}): ${names || "OPEN"}${isSelfOnShift ? " ← YOU" : ""}`);
  }
  lines.push("");

  // This week
  const weekStart = Math.max(1, currentDay);
  const weekEnd = Math.min(31, currentDay + 6);
  lines.push("=== YOUR SHIFTS THIS WEEK ===");
  for (let d = weekStart; d <= weekEnd; d++) {
    const dow = DAY_NAMES[getDayOfWeek(d)];
    const myShifts: string[] = [];
    for (const shift of shiftTypes) {
      const assignments = schedule[`${d}-${shift}`] || [];
      if (assignments.some((a) => a.staffId === SELF_ID)) {
        const coworkers = assignments.filter((a) => a.staffId !== SELF_ID).map((a) => `${a.staffName} (${a.role})`);
        myShifts.push(`${shift} — with ${coworkers.join(", ") || "solo"}`);
      }
    }
    lines.push(myShifts.length > 0 ? `${dow} Mar ${d}: ${myShifts.join("; ")}` : `${dow} Mar ${d}: OFF`);
  }
  lines.push("");

  // Open shifts
  const openShifts: string[] = [];
  for (let d = currentDay; d <= Math.min(31, currentDay + 13); d++) {
    for (const shift of shiftTypes) {
      const assignments = schedule[`${d}-${shift}`] || [];
      const required = getRequired(shift);
      if (assignments.length < required) {
        openShifts.push(`${DAY_NAMES[getDayOfWeek(d)]} Mar ${d} ${shift}: ${assignments.length}/${required} staffed (need ${required - assignments.length} more)`);
      }
    }
  }
  if (openShifts.length > 0) {
    lines.push("=== OPEN SHIFTS (next 2 weeks) ===");
    lines.push(...openShifts);
    lines.push("");
  }

  // Trading block
  if (tradingBlock.length > 0) {
    lines.push("=== SHIFTS ON TRADE BLOCK ===");
    for (const item of tradingBlock) {
      const shiftsDesc = item.shifts.map((s) => `Mar ${s.day} ${s.shift}`).join(", ");
      lines.push(`${item.staffName}: ${shiftsDesc} — "${item.note}"`);
    }
    lines.push("");
  }

  // Leave requests
  if (leaveRequests.length > 0) {
    lines.push("=== LEAVE REQUESTS ===");
    for (const lr of leaveRequests) {
      lines.push(`${lr.staffName}: ${lr.leaveType} Mar ${lr.startDay}-${lr.endDay} (${lr.status})`);
    }
    lines.push("");
  }

  // Leave bank
  lines.push("=== YOUR LEAVE BANK ===");
  lines.push(`PTO: ${selfStaff.leaveBank.pto.total - selfStaff.leaveBank.pto.used} remaining (${selfStaff.leaveBank.pto.used}/${selfStaff.leaveBank.pto.total} used)`);
  lines.push(`Sick: ${selfStaff.leaveBank.sick.total - selfStaff.leaveBank.sick.used} remaining`);
  lines.push(`CME: ${selfStaff.leaveBank.cme.total - selfStaff.leaveBank.cme.used} remaining`);

  // Roster
  lines.push("");
  lines.push("=== TEAM ROSTER ===");
  for (const s of staffMembers) {
    lines.push(`${s.name} — ${s.role}, ${s.type === "FT" ? "Full-Time" : "Part-Time"}, Seniority: ${s.seniority}yr`);
  }

  return lines.join("\n");
}
