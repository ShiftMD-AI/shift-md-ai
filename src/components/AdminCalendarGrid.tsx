import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertCircle, X, UserPlus, ChevronRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  shiftTypes,
  dayNames,
  getDayOfWeek,
  isWeekend,
  roleLabelMap,
  type ShiftType,
  type ShiftAssignment,
  type Role,
} from "@/lib/mockData";
import { getRequired } from "@/lib/constants";

// ── Types ──

interface StaffMember {
  id: string;
  name: string;
  role: Role;
  type: string;
  monthlyHours: number;
  initials?: string;
}

interface AdminCalendarGridProps {
  schedule: Record<string, ShiftAssignment[]>;
  daysInMonth: number;
  staffMembers: StaffMember[];
  isDraft: boolean;
  isPast: boolean;
  isGenerating: boolean;
  monthLabel: string;
  year: number;
  onAssign: (day: number, shift: ShiftType) => void;
  onRemove: (day: number, shift: ShiftType, staffId: string) => void;
}

// ── Role groupings for display ──

type RoleGroup = "provider" | "ma" | "frontdesk";

const ROLE_GROUP_MAP: Record<Role, RoleGroup> = {
  MD: "provider",
  PA: "provider",
  NP: "provider",
  MA: "ma",
  "Front Desk": "frontdesk",
};

const ROLE_GROUP_LABEL: Record<RoleGroup, string> = {
  provider: "P",
  ma: "M",
  frontdesk: "F",
};

const ROLE_GROUP_FULL: Record<RoleGroup, string> = {
  provider: "Providers",
  ma: "Medical Assistants",
  frontdesk: "Front Desk",
};

const ROLE_GROUP_COLORS: Record<RoleGroup, { bg: string; text: string; badge: string }> = {
  provider: { bg: "bg-indigo-50 dark:bg-indigo-950/40", text: "text-indigo-700 dark:text-indigo-300", badge: "bg-indigo-500 text-white" },
  ma: { bg: "bg-teal-50 dark:bg-teal-950/40", text: "text-teal-700 dark:text-teal-300", badge: "bg-teal-500 text-white" },
  frontdesk: { bg: "bg-slate-100 dark:bg-slate-800/40", text: "text-slate-700 dark:text-slate-300", badge: "bg-slate-500 text-white" },
};

const SHIFT_LABELS: Record<string, { short: string; color: string }> = {
  Morning: { short: "AM", color: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40" },
  Mid: { short: "MD", color: "text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40" },
  Evening: { short: "PM", color: "text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40" },
  "On-Call": { short: "OC", color: "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40" },
};

// ── Coverage health calculation ──

type HealthStatus = "green" | "yellow" | "red";

function getDayHealth(
  day: number,
  schedule: Record<string, ShiftAssignment[]>,
): HealthStatus {
  let hasRed = false;
  let hasYellow = false;

  for (const shift of shiftTypes) {
    const key = `${day}-${shift}`;
    const assigned = schedule[key] || [];
    const required = getRequired(shift);
    const providers = assigned.filter((a) => ["MD", "PA", "NP"].includes(a.role));

    if (assigned.length === 0 && required > 0) {
      hasRed = true;
    } else if (shift !== "On-Call" && providers.length === 0) {
      hasRed = true; // No provider on a shift that needs one
    } else if (assigned.length < required) {
      hasYellow = true;
    } else if (assigned.length === required) {
      hasYellow = true; // Met minimum but no buffer
    }
  }

  if (hasRed) return "red";
  if (hasYellow) return "yellow";
  return "green";
}

const HEALTH_COLORS: Record<HealthStatus, string> = {
  green: "bg-emerald-500",
  yellow: "bg-amber-400",
  red: "bg-red-500",
};

// ── Component ──

export default function AdminCalendarGrid({
  schedule,
  daysInMonth,
  staffMembers,
  isDraft,
  isPast,
  isGenerating,
  monthLabel,
  year,
  onAssign,
  onRemove,
}: AdminCalendarGridProps) {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [quickFillTarget, setQuickFillTarget] = useState<{ day: number; shift: ShiftType } | null>(null);

  // Build calendar grid (weeks × 7)
  const calendarWeeks = useMemo(() => {
    const firstDow = getDayOfWeek(1); // 0=Sun
    const weeks: (number | null)[][] = [];
    let currentWeek: (number | null)[] = Array(firstDow).fill(null);

    for (let d = 1; d <= daysInMonth; d++) {
      currentWeek.push(d);
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) currentWeek.push(null);
      weeks.push(currentWeek);
    }
    return weeks;
  }, [daysInMonth]);

  // Compute staff hours for quick-fill sorting
  const staffHours = useMemo(() => {
    const hours: Record<string, number> = {};
    for (const member of staffMembers) {
      hours[member.id] = 0;
    }
    for (const [, assignments] of Object.entries(schedule)) {
      for (const a of assignments) {
        hours[a.staffId] = (hours[a.staffId] || 0) + 8; // ~8hr per shift
      }
    }
    return hours;
  }, [schedule, staffMembers]);

  // Get day cell data
  const getDayData = (day: number) => {
    const byShift: Record<string, ShiftAssignment[]> = {};
    for (const shift of shiftTypes) {
      byShift[shift] = schedule[`${day}-${shift}`] || [];
    }
    return byShift;
  };

  // Group assignments by role group
  const groupByRoleGroup = (assignments: ShiftAssignment[]): Record<RoleGroup, ShiftAssignment[]> => {
    const grouped: Record<RoleGroup, ShiftAssignment[]> = { provider: [], ma: [], frontdesk: [] };
    for (const a of assignments) {
      const group = ROLE_GROUP_MAP[a.role as Role] || "provider";
      grouped[group].push(a);
    }
    return grouped;
  };

  // Quick fill: available staff for a shift
  const getAvailableStaff = (day: number, shift: ShiftType) => {
    const key = `${day}-${shift}`;
    const assigned = new Set((schedule[key] || []).map((a) => a.staffId));
    return staffMembers
      .filter((s) => !assigned.has(s.id))
      .filter((s) => shift !== "On-Call" || ["MD", "PA", "NP"].includes(s.role))
      .sort((a, b) => (staffHours[a.id] || 0) - (staffHours[b.id] || 0));
  };

  const today = new Date().getDate();
  const isCurrentMonth = new Date().getMonth() === new Date(year, new Date().getMonth()).getMonth();

  return (
    <div className={cn("space-y-0", isGenerating && "opacity-40 pointer-events-none")}>
      {/* Calendar Grid */}
      <div className="rounded-lg border border-border bg-card overflow-hidden" id="schedule-grid">
        {/* Weekday headers */}
        <div className="grid grid-cols-7 border-b border-border bg-muted/50">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => (
            <div
              key={d}
              className={cn(
                "text-center py-1.5 sm:py-2 text-[10px] sm:text-xs font-semibold uppercase tracking-wider",
                i === 0 || i === 6 ? "text-destructive/60" : "text-muted-foreground"
              )}
            >
              <span className="sm:hidden">{d[0]}</span>
              <span className="hidden sm:inline">{d}</span>
            </div>
          ))}
        </div>

        {/* Weeks */}
        {calendarWeeks.map((week, wi) => (
          <div key={wi} className="grid grid-cols-7 border-b border-border last:border-0">
            {week.map((day, di) => {
              if (day === null) {
                return <div key={`empty-${di}`} className="bg-muted/20 min-h-[3rem] sm:min-h-[8rem]" />;
              }

              const dayData = getDayData(day);
              const health = getDayHealth(day, schedule);
              const weekend = di === 0 || di === 6;
              const isToday = day === today && isCurrentMonth;

              // Totals for mobile compact view
              let totalAssigned = 0;
              let totalRequired = 0;
              let hasOpen = false;
              for (const shift of shiftTypes) {
                const a = dayData[shift].length;
                const r = getRequired(shift);
                totalAssigned += a;
                totalRequired += r;
                if (a < r) hasOpen = true;
              }

              return (
                <div
                  key={day}
                  onClick={() => setSelectedDay(selectedDay === day ? null : day)}
                  className={cn(
                    "border-r border-border/50 last:border-0 p-0.5 sm:p-1 cursor-pointer transition-colors relative",
                    "min-h-[3rem] sm:min-h-[8rem]",
                    weekend && "bg-muted/15",
                    isToday && "ring-2 ring-inset ring-secondary/40",
                    selectedDay === day && "bg-secondary/5",
                    "hover:bg-muted/30"
                  )}
                >
                  {/* Day header */}
                  <div className="flex items-center justify-between px-0.5 mb-0.5 sm:mb-1">
                    <span className={cn(
                      "text-[11px] sm:text-xs font-bold",
                      isToday ? "text-secondary" : weekend ? "text-destructive/60" : "text-foreground"
                    )}>
                      {day}
                    </span>
                    <div className={cn("w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full shrink-0", HEALTH_COLORS[health])} />
                  </div>

                  {/* ── MOBILE: compact counts ── */}
                  <div className="sm:hidden">
                    <div className="text-center">
                      <span className={cn(
                        "text-[10px] font-bold",
                        hasOpen ? "text-destructive" : "text-emerald-600 dark:text-emerald-400"
                      )}>
                        {totalAssigned}/{totalRequired}
                      </span>
                    </div>
                    {hasOpen && (
                      <div className="text-center mt-0.5">
                        <span className="text-[8px] font-bold text-destructive/70 border border-dashed border-destructive/30 rounded px-1">
                          OPEN
                        </span>
                      </div>
                    )}
                  </div>

                  {/* ── DESKTOP: full shift rows ── */}
                  <div className="hidden sm:block space-y-0.5">
                    {shiftTypes.map((shift) => {
                      const assignments = dayData[shift];
                      const required = getRequired(shift);
                      const isShort = assignments.length < required;
                      const isEmpty = assignments.length === 0;
                      const sl = SHIFT_LABELS[shift];
                      const grouped = groupByRoleGroup(assignments);

                      return (
                        <div key={shift} className="flex items-start gap-0.5">
                          <span className={cn(
                            "text-[9px] font-bold w-5 shrink-0 text-center rounded py-px leading-tight",
                            sl.color
                          )}>
                            {sl.short}
                          </span>
                          <div className="flex-1 min-w-0">
                            {isEmpty && required > 0 ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isDraft && !isPast) setQuickFillTarget({ day, shift });
                                }}
                                className="w-full border border-dashed border-destructive/40 rounded px-1 py-px text-[8px] font-bold text-destructive/70 hover:bg-destructive/5 transition-colors text-center"
                              >
                                OPEN
                              </button>
                            ) : (
                              <div className="flex flex-wrap gap-px">
                                {(["provider", "ma", "frontdesk"] as RoleGroup[]).map((rg) => {
                                  const members = grouped[rg];
                                  if (members.length === 0) return null;
                                  const colors = ROLE_GROUP_COLORS[rg];
                                  return members.map((a) => (
                                    <span
                                      key={a.staffId}
                                      className={cn(
                                        "text-[8px] font-semibold px-1 rounded leading-tight inline-flex items-center gap-px group/tag",
                                        colors.bg, colors.text
                                      )}
                                      title={`${a.staffName} (${a.role})`}
                                    >
                                      {a.staffName.split(" ").pop()?.slice(0, 4)}
                                      {isDraft && !isPast && (
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            onRemove(day, shift, a.staffId);
                                          }}
                                          className="opacity-0 group-hover/tag:opacity-100 ml-px"
                                        >
                                          <X className="w-2 h-2" />
                                        </button>
                                      )}
                                    </span>
                                  ));
                                })}
                                {isShort && isDraft && !isPast && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setQuickFillTarget({ day, shift });
                                    }}
                                    className="text-[8px] border border-dashed border-destructive/30 rounded px-1 text-destructive/60 hover:bg-destructive/5"
                                  >
                                    +{required - assignments.length}
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Legend — compact on mobile */}
      <div className="flex items-center gap-2 sm:gap-4 mt-2 sm:mt-3 px-1 flex-wrap text-[9px] sm:text-[10px] text-muted-foreground">
        <div className="hidden sm:flex items-center gap-3">
          <span className="font-semibold uppercase tracking-wider">Shifts:</span>
          {shiftTypes.map((s) => (
            <span key={s} className={cn("font-bold px-1.5 py-0.5 rounded", SHIFT_LABELS[s].color)}>
              {SHIFT_LABELS[s].short} {s}
            </span>
          ))}
        </div>
        <div className="hidden sm:flex items-center gap-3 ml-auto">
          <span className="font-semibold uppercase tracking-wider">Roles:</span>
          {(["provider", "ma", "frontdesk"] as RoleGroup[]).map((rg) => (
            <span key={rg} className={cn("font-bold px-1.5 py-0.5 rounded", ROLE_GROUP_COLORS[rg].bg, ROLE_GROUP_COLORS[rg].text)}>
              {ROLE_GROUP_LABEL[rg]} {ROLE_GROUP_FULL[rg]}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-500" /> Covered</span>
          <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-400" /> Min</span>
          <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-red-500" /> Gap</span>
        </div>
        <span className="sm:hidden text-[9px]">Tap a day for details</span>
      </div>

      {/* Daily Detail Sidebar */}
      <AnimatePresence>
        {selectedDay !== null && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="mt-3 rounded-lg border border-border bg-card overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold">
                  {dayNames[getDayOfWeek(selectedDay)]}, {monthLabel} {selectedDay}
                </h3>
                <div className={cn("w-2.5 h-2.5 rounded-full", HEALTH_COLORS[getDayHealth(selectedDay, schedule)])} />
              </div>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSelectedDay(null)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {shiftTypes.map((shift) => {
                const assignments = schedule[`${selectedDay}-${shift}`] || [];
                const required = getRequired(shift);
                const isShort = assignments.length < required;
                const grouped = groupByRoleGroup(assignments);
                const sl = SHIFT_LABELS[shift];

                return (
                  <div
                    key={shift}
                    className={cn(
                      "rounded-lg border p-3 space-y-2",
                      isShort ? "border-destructive/30 bg-destructive/5" : "border-border"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className={cn("text-xs font-bold px-1.5 py-0.5 rounded", sl.color)}>
                          {shift}
                        </span>
                      </div>
                      <span className={cn(
                        "text-[10px] font-semibold",
                        isShort ? "text-destructive" : "text-emerald-600 dark:text-emerald-400"
                      )}>
                        {assignments.length}/{required}
                      </span>
                    </div>

                    {/* Grouped staff */}
                    {(["provider", "ma", "frontdesk"] as RoleGroup[]).map((rg) => {
                      const members = grouped[rg];
                      if (members.length === 0) return null;
                      const colors = ROLE_GROUP_COLORS[rg];
                      return (
                        <div key={rg}>
                          <p className={cn("text-[9px] font-bold uppercase tracking-wider mb-0.5", colors.text)}>
                            {ROLE_GROUP_FULL[rg]}
                          </p>
                          <div className="space-y-0.5">
                            {members.map((a) => (
                              <div key={a.staffId} className={cn("flex items-center justify-between px-2 py-1 rounded text-xs", colors.bg)}>
                                <span className={cn("font-medium", colors.text)}>{a.staffName}</span>
                                <div className="flex items-center gap-1">
                                  <Badge variant="outline" className="text-[9px] h-4 px-1">{roleLabelMap[a.role as Role]}</Badge>
                                  {isDraft && !isPast && (
                                    <button onClick={() => onRemove(selectedDay, shift, a.staffId)}>
                                      <X className="w-3 h-3 text-destructive/60 hover:text-destructive" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}

                    {/* Open slots */}
                    {isShort && (
                      <div className="space-y-0.5">
                        {Array.from({ length: required - assignments.length }).map((_, i) => (
                          <button
                            key={i}
                            onClick={() => {
                              if (isDraft && !isPast) {
                                setQuickFillTarget({ day: selectedDay, shift });
                              }
                            }}
                            className="w-full border border-dashed border-destructive/40 rounded px-2 py-1 text-[10px] font-bold text-destructive/70 hover:bg-destructive/5 transition-colors flex items-center gap-1 justify-center"
                          >
                            <AlertCircle className="w-3 h-3" />
                            OPEN
                          </button>
                        ))}
                      </div>
                    )}

                    {isDraft && !isPast && !isShort && (
                      <button
                        onClick={() => onAssign(selectedDay, shift)}
                        className="w-full text-[10px] text-primary hover:text-primary/80 flex items-center gap-1 justify-center py-1"
                      >
                        <UserPlus className="w-3 h-3" /> Add staff
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Fill Popover */}
      <AnimatePresence>
        {quickFillTarget && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="mt-3 rounded-lg border border-border bg-card overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-bold">
                  Quick Fill — {dayNames[getDayOfWeek(quickFillTarget.day)]} {monthLabel} {quickFillTarget.day}, {quickFillTarget.shift}
                </h3>
              </div>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setQuickFillTarget(null)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="p-3 max-h-[300px] overflow-y-auto">
              <p className="text-[10px] text-muted-foreground mb-2 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Sorted by fewest scheduled hours (least overtime first)
              </p>
              <div className="space-y-1">
                {getAvailableStaff(quickFillTarget.day, quickFillTarget.shift).map((member) => {
                  const group = ROLE_GROUP_MAP[member.role];
                  const colors = ROLE_GROUP_COLORS[group];
                  const hours = staffHours[member.id] || 0;
                  const pct = Math.round((hours / member.monthlyHours) * 100);
                  return (
                    <button
                      key={member.id}
                      onClick={() => {
                        onAssign(quickFillTarget.day, quickFillTarget.shift);
                        // The parent's onAssign opens the assign dialog — keep quickfill open
                      }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors hover:bg-muted/50 text-left",
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <div className={cn("w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0", colors.badge)}>
                          {ROLE_GROUP_LABEL[group]}
                        </div>
                        <div>
                          <p className="font-medium text-xs">{member.name}</p>
                          <p className="text-[10px] text-muted-foreground">{roleLabelMap[member.role]}{member.type === "PT" ? " · Part-time" : ""}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={cn("text-[10px] font-semibold", pct > 90 ? "text-destructive" : pct > 70 ? "text-amber-600" : "text-muted-foreground")}>
                          {hours}h / {member.monthlyHours}h
                        </p>
                        <div className="w-16 h-1 rounded-full bg-muted mt-0.5 overflow-hidden">
                          <div
                            className={cn("h-full rounded-full", pct > 90 ? "bg-destructive" : pct > 70 ? "bg-amber-400" : "bg-emerald-500")}
                            style={{ width: `${Math.min(pct, 100)}%` }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
                {getAvailableStaff(quickFillTarget.day, quickFillTarget.shift).length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">No available staff for this shift</p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
