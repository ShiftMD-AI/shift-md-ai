import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence, PanInfo } from "framer-motion";
import {
  ChevronLeft, ChevronRight, ChevronUp, Sun, Moon, Sunset, Phone, DollarSign, Search, X,
  AlertCircle, HandHelping, Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  shiftTypes, getDayOfWeek, isWeekend,
  staffMembers, shiftDurationHours,
  getAvailableHours, formatHour,
  type ShiftType, type ShiftAssignment, type Role,
} from "@/lib/mockData";

const MONTHS = [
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

const DAY_NAMES_SHORT = ["S", "M", "T", "W", "T", "F", "S"];
const DAY_NAMES_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const shiftIcons: Record<ShiftType, typeof Sun> = { Morning: Sun, Mid: Sunset, Evening: Moon, "On-Call": Phone };
const shiftTimeLabel = (s: ShiftType) => ({ Morning: "8a – 4p", Mid: "12p – 12a", Evening: "4p – 12a", "On-Call": "10p – 6a" }[s]);
const shiftTimeFull = (s: ShiftType) => ({ Morning: "8:00 AM – 4:00 PM", Mid: "12:00 PM – 12:00 AM", Evening: "4:00 PM – 12:00 AM", "On-Call": "10:00 PM – 6:00 AM" }[s]);

const shiftColor: Record<ShiftType, { bg: string; icon: string; accent: string; text: string }> = {
  Morning: { bg: "bg-amber-500/8", icon: "text-amber-500 bg-amber-500/15", accent: "border-l-amber-400", text: "text-amber-600" },
  Mid: { bg: "bg-sky-500/8", icon: "text-sky-500 bg-sky-500/15", accent: "border-l-sky-400", text: "text-sky-600" },
  Evening: { bg: "bg-indigo-500/8", icon: "text-indigo-500 bg-indigo-500/15", accent: "border-l-indigo-400", text: "text-indigo-600" },
  "On-Call": { bg: "bg-rose-500/8", icon: "text-rose-500 bg-rose-500/15", accent: "border-l-rose-400", text: "text-rose-600" },
};

interface MobileScheduleViewProps {
  selectedMonth: number;
  onMonthChange: (month: number) => void;
  schedule: Record<string, ShiftAssignment[]>;
  selfId: string;
  tradeBlockKeys?: Set<string>;
  premiumKeys?: Set<string>;
  onShiftClick?: (day: number, shift: ShiftType, staffId: string, staffName: string, role: Role) => void;
  showMode?: "my-schedule" | "full-schedule";
  initialViewMode?: "day" | "week";
}

const MobileScheduleView = ({
  selectedMonth, onMonthChange, schedule, selfId,
  tradeBlockKeys = new Set(), premiumKeys = new Set(),
  onShiftClick, showMode = "full-schedule", initialViewMode = "day",
}: MobileScheduleViewProps) => {
  const monthInfo = MONTHS[selectedMonth];
  const daysInMonth = monthInfo.days;
  const today = 6;
  const currentMonth = 2;

  const [mobileViewMode, setMobileViewMode] = useState<"day" | "week">(initialViewMode);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [calendarExpanded, setCalendarExpanded] = useState(true);
  const [selectedDay, setSelectedDay] = useState(selectedMonth === currentMonth ? today : 1);

  useEffect(() => { setSelectedDay(selectedMonth === currentMonth ? today : 1); }, [selectedMonth]);

  const firstDow = getDayOfWeek(1);
  const calendarCells = useMemo(() => {
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDow; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [firstDow, daysInMonth]);

  const weeks = useMemo(() => {
    const w: (number | null)[][] = [];
    for (let i = 0; i < calendarCells.length; i += 7) w.push(calendarCells.slice(i, i + 7));
    return w;
  }, [calendarCells]);

  const selectedWeekIndex = useMemo(() => weeks.findIndex(w => w.includes(selectedDay)), [weeks, selectedDay]);
  const getRequired = (shift: ShiftType) => (shift === "Mid" ? 2 : shift === "On-Call" ? 1 : 3);

  const dayHasMyShift = (day: number) => {
    for (const s of shiftTypes) { if ((schedule[`${day}-${s}`] || []).some(a => a.staffId === selfId)) return true; }
    return false;
  };
  const dayHasOpenShift = (day: number) => {
    for (const s of shiftTypes) { if ((schedule[`${day}-${s}`] || []).length < getRequired(s)) return true; }
    return false;
  };

  // Build unified timeline for a day — every shift slot in order
  const buildTimeline = (day: number) => {
    const myShiftsOnDay: ShiftType[] = [];
    for (const s of shiftTypes) {
      if ((schedule[`${day}-${s}`] || []).some(a => a.staffId === selfId)) myShiftsOnDay.push(s);
    }

    return shiftTypes.map(shift => {
      const key = `${day}-${shift}`;
      const assignments = schedule[key] || [];
      const required = getRequired(shift);
      const isMine = assignments.some(a => a.staffId === selfId);
      const isOpen = assignments.length < required;
      const openSlots = Math.max(0, required - assignments.length);
      const isPremium = premiumKeys.has(key);

      // Overlap detection for open shifts
      let availability = null;
      if (isOpen && !isMine) {
        availability = myShiftsOnDay.length > 0
          ? getAvailableHours(shift, myShiftsOnDay)
          : { availableStart: 0, availableEnd: 0, hours: shiftDurationHours[shift], isPartial: false };
      }

      // Value estimate
      const me = staffMembers.find(s => s.id === selfId);
      const hours = availability?.hours ?? shiftDurationHours[shift];
      const value = me?.hourlyRate ? Math.round(me.hourlyRate * hours * (isPremium ? 1.25 : 1)) : 0;

      return { shift, assignments, required, isMine, isOpen, openSlots, isPremium, availability, value };
    });
  };

  const timeline = useMemo(() => buildTimeline(selectedDay), [selectedDay, schedule, selfId, premiumKeys]);
  const dow = getDayOfWeek(selectedDay);

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 50) {
      if (info.offset.x > 0 && selectedDay > 1) setSelectedDay(d => d - 1);
      else if (info.offset.x < 0 && selectedDay < daysInMonth) setSelectedDay(d => d + 1);
    }
  };

  return (
    <div className="space-y-0">
      {/* Header */}
      <div className="flex items-center justify-between px-1 pb-1">
        <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => { onMonthChange(Math.max(0, selectedMonth - 1)); if (navigator.vibrate) navigator.vibrate(10); }} disabled={selectedMonth === 0}>
          <ChevronLeft className="w-5 h-5" />
        </Button>
        {searchOpen ? (
          <div className="relative flex-1 mx-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input placeholder="Search provider..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="h-9 pl-9 pr-8 text-sm rounded-full" autoFocus />
            <Button type="button" variant="ghost" size="icon" onClick={() => { setSearchQuery(""); setSearchOpen(false); }} className="absolute right-0.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full" aria-label="Close search">
              <X className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <h2 className="text-[17px] font-semibold tracking-tight">{monthInfo.label} 2026</h2>
        )}
        <div className="flex items-center">
          {!searchOpen && (
            <>
              {!(selectedMonth === currentMonth && selectedDay === today) && (
                <Button variant="ghost" size="sm" className="h-9 px-2 text-[13px] font-semibold text-secondary" onClick={() => { onMonthChange(currentMonth); setSelectedDay(today); if (navigator.vibrate) navigator.vibrate(10); }}>
                  Today
                </Button>
              )}
              <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => setSearchOpen(true)} aria-label="Search">
                <Search className="w-[18px] h-[18px]" />
              </Button>
            </>
          )}
          <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => { onMonthChange(Math.min(11, selectedMonth + 1)); if (navigator.vibrate) navigator.vibrate(10); }} disabled={selectedMonth === 11}>
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Segmented Control */}
      <div className="flex items-center justify-end px-3 pb-2">
        <div className="relative flex rounded-[9px] bg-muted/60 p-[2px]">
          <motion.div className="absolute top-[2px] bottom-[2px] rounded-[7px] bg-background shadow-sm" initial={false}
            animate={{ left: mobileViewMode === "day" ? 2 : "50%", right: mobileViewMode === "week" ? 2 : "50%" }}
            transition={{ type: "spring", stiffness: 500, damping: 35 }} />
          <button className={cn("relative z-10 text-[13px] font-medium h-8 px-4 rounded-[7px]", mobileViewMode === "day" ? "text-foreground" : "text-muted-foreground")} onClick={() => { setMobileViewMode("day"); if (navigator.vibrate) navigator.vibrate(10); }}>Day</button>
          <button className={cn("relative z-10 text-[13px] font-medium h-8 px-4 rounded-[7px]", mobileViewMode === "week" ? "text-foreground" : "text-muted-foreground")} onClick={() => { setMobileViewMode("week"); if (navigator.vibrate) navigator.vibrate(10); }}>Week</button>
        </div>
      </div>

      {/* Calendar */}
      <motion.div className="bg-card rounded-2xl border border-border overflow-hidden mx-1"
        onPanEnd={(_, info) => {
          if (Math.abs(info.offset.y) > 30 && Math.abs(info.offset.y) > Math.abs(info.offset.x)) {
            setCalendarExpanded(info.offset.y > 0);
          }
          if (Math.abs(info.offset.x) > 60 && Math.abs(info.offset.x) > Math.abs(info.offset.y) * 1.5) {
            if (info.offset.x > 0 && selectedMonth > 0) onMonthChange(selectedMonth - 1);
            else if (info.offset.x < 0 && selectedMonth < 11) onMonthChange(selectedMonth + 1);
            if (navigator.vibrate) navigator.vibrate(10);
          }
        }}
      >
        <div className="grid grid-cols-7 px-1 pt-2">
          {DAY_NAMES_SHORT.map((d, i) => (
            <div key={i} className="text-center text-[11px] font-medium text-muted-foreground py-1">{d}</div>
          ))}
        </div>

        <motion.div className="px-1 overflow-hidden" initial={false} animate={{ height: calendarExpanded ? "auto" : undefined }} transition={{ type: "spring", stiffness: 400, damping: 32 }}>
          {(calendarExpanded ? weeks : [weeks[selectedWeekIndex] || weeks[0]]).map((week, wi) => (
            <div key={calendarExpanded ? wi : `c-${wi}`} className="grid grid-cols-7 gap-0.5">
              {week.map((day, di) => {
                if (day === null) return <div key={di} className="min-h-[44px]" />;
                const isToday = day === today && selectedMonth === currentMonth;
                const isSelected = day === selectedDay;
                const hasMyShift = dayHasMyShift(day);
                const hasOpen = dayHasOpenShift(day);
                const weekend = isWeekend(day);

                return (
                  <button key={di} onClick={() => { setSelectedDay(day); if (navigator.vibrate) navigator.vibrate(6); }}
                    className={cn(
                      "min-h-[44px] flex flex-col items-center justify-center relative",
                      isSelected ? "rounded-full bg-secondary text-secondary-foreground"
                        : isToday ? "rounded-full bg-secondary/15 text-secondary"
                        : weekend ? "text-muted-foreground/60" : "text-foreground",
                      !isSelected && "active:scale-[0.97]"
                    )}
                  >
                    <span className={cn("text-[13px] leading-none", (isSelected || isToday || hasMyShift) ? "font-bold" : "font-normal")}>{day}</span>
                    <div className="flex items-center gap-[3px] mt-0.5 h-[5px]">
                      {hasMyShift && <div className={cn("w-[5px] h-[5px] rounded-full", isSelected ? "bg-secondary-foreground" : "bg-secondary")} />}
                      {hasOpen && <div className={cn("w-3 h-[2.5px] rounded-full", isSelected ? "bg-red-300" : "bg-red-500")} />}
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </motion.div>

        <button onClick={() => setCalendarExpanded(p => !p)} className="w-full flex items-center justify-center py-2 text-muted-foreground min-h-[44px]">
          <motion.div animate={{ rotate: calendarExpanded ? 0 : 180 }} transition={{ type: "spring", stiffness: 500, damping: 30 }}>
            <ChevronUp className="w-4 h-4" />
          </motion.div>
        </button>
      </motion.div>

      {/* ── Day Detail: Unified Timeline ── */}
      {mobileViewMode === "day" && (
        <AnimatePresence mode="wait">
          <motion.div key={selectedDay} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={{ type: "spring", stiffness: 500, damping: 35 }}
            drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.3} onDragEnd={handleDragEnd}
            className="pt-3 px-1 space-y-1.5 touch-pan-y"
          >
            <div className="px-1 pb-1">
              <h3 className="text-[17px] font-semibold">{DAY_NAMES_FULL[dow]}, {monthInfo.short} {selectedDay}</h3>
            </div>

            {/* Every shift slot as a timeline row */}
            {timeline.map(({ shift, assignments, isMine, isOpen, openSlots, isPremium, availability, value }) => {
              const Icon = shiftIcons[shift];
              const colors = shiftColor[shift];
              const isBlocked = isOpen && !isMine && availability === null;
              const isPartial = isOpen && !isMine && (availability?.isPartial ?? false);
              const canPickUp = isOpen && !isMine && !isBlocked;

              return (
                <div key={shift} className={cn(
                  "rounded-2xl border border-l-[4px] p-3 transition-colors",
                  colors.accent,
                  isMine ? colors.bg : isOpen && !isBlocked ? "bg-red-500/[0.04] border-red-500/20" : "bg-muted/[0.03] border-border/50"
                )}>
                  {/* Shift header — always visible */}
                  <div className="flex items-center gap-2.5">
                    <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
                      isMine ? colors.icon : isOpen && !isBlocked ? "bg-red-500/12 text-red-500" : "bg-muted/60 text-muted-foreground"
                    )}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={cn("text-[15px] font-semibold", isMine ? "text-foreground" : isOpen && !isBlocked ? "text-red-600" : "text-muted-foreground")}>{shift}</span>
                        {isMine && (
                          <span className="text-[11px] font-semibold text-secondary bg-secondary/10 px-1.5 py-0.5 rounded-md">You</span>
                        )}
                        {isOpen && !isMine && !isBlocked && (
                          <span className="text-[11px] font-semibold text-red-500 bg-red-500/10 px-1.5 py-0.5 rounded-md">{openSlots} open</span>
                        )}
                        {isPremium && (
                          <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                            <DollarSign className="w-3 h-3" />Bonus
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Clock className="w-3 h-3 text-muted-foreground" />
                        <span className="text-[12px] text-muted-foreground">{shiftTimeFull(shift)}</span>
                      </div>
                    </div>
                  </div>

                  {/* My shift detail */}
                  {isMine && (
                    <div className="mt-2.5 pl-[42px]">
                      <p className="text-[12px] text-muted-foreground">{shiftDurationHours[shift]}h · {assignments.length}/{assignments.length + (isOpen ? openSlots : 0)} staffed</p>
                    </div>
                  )}

                  {/* Open shift: pickup section */}
                  {canPickUp && (
                    <div className="mt-3 pl-[42px] space-y-2.5">
                      {/* Partial overlap notice */}
                      {isPartial && availability && (
                        <div className="flex items-center gap-2 text-[12px] text-amber-700 bg-amber-500/8 rounded-lg px-2.5 py-1.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>You can cover <strong>{formatHour(availability.availableStart)} – {formatHour(availability.availableEnd)}</strong> ({availability.hours}h)</span>
                        </div>
                      )}

                      {/* Value + CTA row */}
                      <div className="flex items-center gap-2">
                        {value > 0 && (
                          <span className="text-[13px] font-bold text-emerald-600">~${value}</span>
                        )}
                        <button
                          onClick={() => { onShiftClick?.(selectedDay, shift, selfId, "", "MD" as Role); if (navigator.vibrate) navigator.vibrate(20); }}
                          className="flex-1 flex items-center justify-center gap-1.5 h-10 rounded-xl bg-secondary text-secondary-foreground text-[13px] font-semibold active:scale-[0.97] transition-all"
                        >
                          <HandHelping className="w-4 h-4" />
                          {isPartial && availability ? `Cover ${availability.hours}h` : "Pick Up Shift"}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Blocked overlap */}
                  {isBlocked && isOpen && !isMine && (
                    <div className="mt-2 pl-[42px]">
                      <p className="text-[12px] text-muted-foreground">Conflicts with your schedule</p>
                    </div>
                  )}

                  {/* Fully staffed, not mine */}
                  {!isMine && !isOpen && (
                    <div className="mt-1 pl-[42px]">
                      <p className="text-[12px] text-muted-foreground">Fully staffed</p>
                    </div>
                  )}
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      )}

      {/* ── Week View ── */}
      {mobileViewMode === "week" && (
        <div className="pt-3 px-1 space-y-4">
          <h3 className="text-[15px] font-semibold px-1">
            Week of {monthInfo.short} {weeks[selectedWeekIndex]?.find(d => d !== null) ?? 1}
          </h3>
          {(weeks[selectedWeekIndex] || []).map(day => {
            if (day === null) return null;
            const dayDow = getDayOfWeek(day);
            const dayTimeline = buildTimeline(day);
            const myShifts = dayTimeline.filter(t => t.isMine);
            const openShifts = dayTimeline.filter(t => t.isOpen && !t.isMine && t.availability !== null);

            return (
              <div key={day}>
                <button onClick={() => { setSelectedDay(day); setMobileViewMode("day"); }}
                  className={cn("text-[13px] font-semibold px-1 mb-1.5 hover:text-secondary transition-colors", day === selectedDay && "text-secondary")}>
                  {DAY_NAMES_FULL[dayDow]}, {monthInfo.short} {day}
                  {myShifts.length === 0 && openShifts.length === 0 && <span className="text-muted-foreground font-normal ml-2">Off</span>}
                </button>

                {(myShifts.length > 0 || openShifts.length > 0) && (
                  <div className="space-y-1">
                    {/* My shifts — compact */}
                    {myShifts.map(({ shift }) => {
                      const Icon = shiftIcons[shift];
                      const colors = shiftColor[shift];
                      return (
                        <div key={shift} className={cn("flex items-center gap-2.5 rounded-xl border border-l-[3px] px-3 py-2", colors.bg, colors.accent)}>
                          <div className={cn("w-6 h-6 rounded-lg flex items-center justify-center", colors.icon)}><Icon className="w-3.5 h-3.5" /></div>
                          <span className="text-[13px] font-semibold">{shift}</span>
                          <span className="text-[12px] text-muted-foreground">{shiftTimeLabel(shift)}</span>
                          <span className="text-[11px] font-semibold text-secondary bg-secondary/10 px-1.5 py-0.5 rounded-md ml-auto">You</span>
                        </div>
                      );
                    })}

                    {/* Open shifts — compact with pick up */}
                    {openShifts.map(({ shift, openSlots, value }) => {
                      const Icon = shiftIcons[shift];
                      return (
                        <div key={`o-${shift}`} className="flex items-center gap-2.5 rounded-xl border border-red-500/20 bg-red-500/[0.04] border-l-[3px] border-l-red-400 px-3 py-2">
                          <div className="w-6 h-6 rounded-lg flex items-center justify-center bg-red-500/12 text-red-500"><Icon className="w-3.5 h-3.5" /></div>
                          <div className="flex-1 min-w-0">
                            <span className="text-[13px] font-semibold text-red-600">{shift}</span>
                            <span className="text-[12px] text-muted-foreground ml-1.5">{shiftTimeLabel(shift)}</span>
                          </div>
                          {value > 0 && <span className="text-[12px] font-bold text-emerald-600">~${value}</span>}
                          <button onClick={() => onShiftClick?.(day, shift, selfId, "", "MD" as Role)}
                            className="text-[12px] font-semibold text-secondary-foreground bg-secondary px-3 py-1 rounded-full active:scale-[0.97] transition-all">
                            Pick Up
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MobileScheduleView;
