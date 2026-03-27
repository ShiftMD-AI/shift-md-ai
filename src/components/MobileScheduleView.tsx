import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence, PanInfo } from "framer-motion";
import {
  ChevronLeft, ChevronRight, ChevronUp, Sun, Moon, Sunset, Phone, Repeat2, DollarSign, Search, X,
  AlertCircle, HandHelping, Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  shiftTypes, getDayOfWeek, isWeekend,
  roleColorMap, staffMembers, shiftDurationHours,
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

const shiftIcons: Record<ShiftType, typeof Sun> = {
  Morning: Sun,
  Mid: Sunset,
  Evening: Moon,
  "On-Call": Phone,
};

const shiftTimeLabel = (shift: ShiftType) => {
  switch (shift) {
    case "Morning": return "8a – 4p";
    case "Mid": return "12p – 12a";
    case "Evening": return "4p – 12a";
    case "On-Call": return "10p – 6a";
  }
};

const shiftTimeLabelFull = (shift: ShiftType) => {
  switch (shift) {
    case "Morning": return "8:00 AM – 4:00 PM";
    case "Mid": return "12:00 PM – 12:00 AM";
    case "Evening": return "4:00 PM – 12:00 AM";
    case "On-Call": return "10:00 PM – 6:00 AM";
  }
};

const shiftBgColor: Record<ShiftType, string> = {
  Morning: "bg-shift-morning/10 border-shift-morning/25",
  Mid: "bg-shift-mid/10 border-shift-mid/25",
  Evening: "bg-shift-evening/10 border-shift-evening/25",
  "On-Call": "bg-shift-oncall/10 border-shift-oncall/25",
};

const shiftIconColor: Record<ShiftType, string> = {
  Morning: "text-shift-morning bg-shift-morning/20",
  Mid: "text-shift-mid bg-shift-mid/20",
  Evening: "text-shift-evening bg-shift-evening/20",
  "On-Call": "text-shift-oncall bg-shift-oncall/20",
};

const shiftAccentColor: Record<ShiftType, string> = {
  Morning: "border-l-shift-morning",
  Mid: "border-l-shift-mid",
  Evening: "border-l-shift-evening",
  "On-Call": "border-l-shift-oncall",
};

// Estimate shift value for the current user
function estimateShiftValue(selfId: string, shift: ShiftType, isPremium: boolean): string | null {
  const me = staffMembers.find(s => s.id === selfId);
  if (!me?.hourlyRate) return null;
  const hours = shiftDurationHours[shift];
  const base = me.hourlyRate * hours;
  const total = isPremium ? Math.round(base * 1.25) : base;
  return `$${total.toLocaleString()}`;
}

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

const LONG_PRESS_DURATION = 500;

const PROGRESS_RING_SIZE = 36;
const PROGRESS_RING_STROKE = 2.5;
const PROGRESS_RING_RADIUS = (PROGRESS_RING_SIZE - PROGRESS_RING_STROKE) / 2;
const PROGRESS_RING_CIRCUMFERENCE = 2 * Math.PI * PROGRESS_RING_RADIUS;

function LongPressStaffRow({
  assignment: a,
  isSelf,
  canTrade,
  selfId,
  onTrade,
}: {
  assignment: ShiftAssignment;
  isSelf: boolean;
  canTrade: boolean;
  selfId: string;
  onTrade: () => void;
}) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pressing, setPressing] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const didLongPress = useRef(false);

  const startPress = useCallback(() => {
    if (!canTrade) return;
    didLongPress.current = false;
    setPressing(true);
    timerRef.current = setTimeout(() => {
      didLongPress.current = true;
      setPressing(false);
      setShowHint(true);
      if (navigator.vibrate) navigator.vibrate(30);
      onTrade();
      setTimeout(() => setShowHint(false), 1200);
    }, LONG_PRESS_DURATION);
  }, [canTrade, onTrade]);

  const cancelPress = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setPressing(false);
  }, []);

  const handleClick = useCallback(() => {
    if (didLongPress.current) return;
    if (!canTrade) return;
    setShowHint(true);
    setTimeout(() => setShowHint(false), 1500);
  }, [canTrade]);

  useEffect(() => {
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  return (
    <div
      onTouchStart={startPress}
      onTouchEnd={cancelPress}
      onTouchCancel={cancelPress}
      onMouseDown={startPress}
      onMouseUp={cancelPress}
      onMouseLeave={cancelPress}
      onClick={handleClick}
      className={cn(
        "flex items-center gap-2.5 py-2 px-2.5 rounded-lg transition-all relative select-none",
        isSelf ? "bg-primary/10 ring-1 ring-primary/20" : "bg-background/60",
        canTrade && "cursor-pointer",
        pressing && "scale-[0.97] bg-accent/40"
      )}
    >
      <div className="relative shrink-0" style={{ width: PROGRESS_RING_SIZE, height: PROGRESS_RING_SIZE }}>
        <AnimatePresence>
          {pressing && (
            <motion.svg className="absolute inset-0 -rotate-90 pointer-events-none" width={PROGRESS_RING_SIZE} height={PROGRESS_RING_SIZE} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <circle cx={PROGRESS_RING_SIZE / 2} cy={PROGRESS_RING_SIZE / 2} r={PROGRESS_RING_RADIUS} fill="none" className="stroke-primary/15" strokeWidth={PROGRESS_RING_STROKE} />
              <motion.circle cx={PROGRESS_RING_SIZE / 2} cy={PROGRESS_RING_SIZE / 2} r={PROGRESS_RING_RADIUS} fill="none" className="stroke-primary" strokeWidth={PROGRESS_RING_STROKE} strokeLinecap="round" strokeDasharray={PROGRESS_RING_CIRCUMFERENCE} initial={{ strokeDashoffset: PROGRESS_RING_CIRCUMFERENCE }} animate={{ strokeDashoffset: 0 }} transition={{ duration: LONG_PRESS_DURATION / 1000, ease: "linear" }} />
            </motion.svg>
          )}
        </AnimatePresence>
        <div className={cn(
          "absolute inset-0 m-auto w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold",
          isSelf ? "bg-primary text-primary-foreground" : roleColorMap[a.role]
        )}>
          {a.staffName.split(" ").map(n => n[0]).join("")}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm font-semibold truncate", isSelf && "text-primary")}>
          {a.staffName}
          {isSelf && <span className="text-[11px] font-normal text-primary/70 ml-1">(You)</span>}
        </p>
        <p className="text-[11px] text-muted-foreground">{a.role}</p>
      </div>
      {canTrade && !showHint && <Repeat2 className="w-4 h-4 text-muted-foreground/40 shrink-0" />}
      <AnimatePresence>
        {showHint && canTrade && !pressing && (
          <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="text-[11px] font-medium text-primary shrink-0 flex items-center gap-1">
            <Repeat2 className="w-3 h-3" />Hold to trade
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

const MobileScheduleView = ({
  selectedMonth,
  onMonthChange,
  schedule,
  selfId,
  tradeBlockKeys = new Set(),
  premiumKeys = new Set(),
  onShiftClick,
  showMode = "full-schedule",
  initialViewMode = "day",
}: MobileScheduleViewProps) => {
  const monthInfo = MONTHS[selectedMonth];
  const daysInMonth = monthInfo.days;
  const today = 6;
  const currentMonth = 2;

  const [showOpenShifts, setShowOpenShifts] = useState(true);
  const [mobileViewMode, setMobileViewMode] = useState<"day" | "week">(initialViewMode);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [calendarExpanded, setCalendarExpanded] = useState(true);

  const [selectedDay, setSelectedDay] = useState(
    selectedMonth === currentMonth ? today : 1
  );

  useEffect(() => {
    setSelectedDay(selectedMonth === currentMonth ? today : 1);
  }, [selectedMonth]);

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
    for (let i = 0; i < calendarCells.length; i += 7) {
      w.push(calendarCells.slice(i, i + 7));
    }
    return w;
  }, [calendarCells]);

  const selectedWeekIndex = useMemo(() => {
    return weeks.findIndex(week => week.includes(selectedDay));
  }, [weeks, selectedDay]);

  const getRequired = (shift: ShiftType) => (shift === "Mid" ? 2 : shift === "On-Call" ? 1 : 3);

  const dayHasMyShift = (day: number) => {
    for (const shift of shiftTypes) {
      const assignments = schedule[`${day}-${shift}`] || [];
      if (assignments.some(a => a.staffId === selfId)) return true;
    }
    return false;
  };

  const dayHasOpenShift = (day: number) => {
    for (const shift of shiftTypes) {
      const assignments = schedule[`${day}-${shift}`] || [];
      if (assignments.length < getRequired(shift)) return true;
    }
    return false;
  };

  // My shifts for selected day
  const myDayShifts = useMemo(() => {
    const result: { shift: ShiftType; assignments: ShiftAssignment[]; required: number; isOpen: boolean }[] = [];
    for (const shift of shiftTypes) {
      const key = `${selectedDay}-${shift}`;
      const allAssignments = schedule[key] || [];
      const required = getRequired(shift);
      const myAssignments = allAssignments.filter(a => a.staffId === selfId);
      if (myAssignments.length === 0) continue;
      result.push({ shift, assignments: myAssignments, required, isOpen: allAssignments.length < required });
    }
    return result;
  }, [selectedDay, schedule, selfId]);

  // Open shifts for selected day
  const openDayShifts = useMemo(() => {
    const result: { shift: ShiftType; assignments: ShiftAssignment[]; required: number; openSlots: number }[] = [];
    for (const shift of shiftTypes) {
      const key = `${selectedDay}-${shift}`;
      const allAssignments = schedule[key] || [];
      const required = getRequired(shift);
      const openSlots = required - allAssignments.length;
      if (openSlots <= 0) continue;
      result.push({ shift, assignments: allAssignments, required, openSlots });
    }
    return result;
  }, [selectedDay, schedule]);

  const dow = getDayOfWeek(selectedDay);

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 50) {
      if (info.offset.x > 0 && selectedDay > 1) setSelectedDay(d => d - 1);
      else if (info.offset.x < 0 && selectedDay < daysInMonth) setSelectedDay(d => d + 1);
    }
  };

  return (
    <div className="space-y-0">
      {/* Month Header — iOS navigation bar style */}
      <div className="flex items-center justify-between px-1 pb-1">
        <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => { onMonthChange(Math.max(0, selectedMonth - 1)); if (navigator.vibrate) navigator.vibrate(10); }} disabled={selectedMonth === 0}>
          <ChevronLeft className="w-5 h-5" />
        </Button>
        {searchOpen ? (
          <div className="relative flex-1 mx-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input placeholder="Search provider..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="h-9 pl-9 pr-8 text-sm rounded-full" autoFocus />
            <Button type="button" variant="ghost" size="icon" onClick={() => { setSearchQuery(""); setSearchOpen(false); }} className="absolute right-0.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full" aria-label="Close search">
              <X className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <h2 className="text-[17px] font-semibold tracking-tight">{monthInfo.label} 2026</h2>
        )}
        <div className="flex items-center gap-0">
          {!searchOpen && (
            <>
              {/* Today button */}
              {!(selectedMonth === currentMonth && selectedDay === today) && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 px-2.5 text-xs font-semibold text-secondary"
                  onClick={() => { onMonthChange(currentMonth); setSelectedDay(today); if (navigator.vibrate) navigator.vibrate(10); }}
                >
                  Today
                </Button>
              )}
              <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => setSearchOpen(true)} aria-label="Search providers">
                <Search className="w-[18px] h-[18px]" />
              </Button>
            </>
          )}
          <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => { onMonthChange(Math.min(11, selectedMonth + 1)); if (navigator.vibrate) navigator.vibrate(10); }} disabled={selectedMonth === 11}>
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* iOS Segmented Control — Day / Week */}
      <div className="flex items-center justify-end px-3 pb-2">
        <div className="relative flex rounded-[9px] bg-muted/60 p-[2px]">
          {/* Sliding pill indicator */}
          <motion.div
            className="absolute top-[2px] bottom-[2px] rounded-[7px] bg-background shadow-sm"
            initial={false}
            animate={{ left: mobileViewMode === "day" ? 2 : "50%", right: mobileViewMode === "week" ? 2 : "50%" }}
            transition={{ type: "spring", stiffness: 500, damping: 35 }}
          />
          <button
            className={cn("relative z-10 text-[13px] font-medium h-8 px-4 rounded-[7px] transition-colors", mobileViewMode === "day" ? "text-foreground" : "text-muted-foreground")}
            onClick={() => { setMobileViewMode("day"); if (navigator.vibrate) navigator.vibrate(10); }}
          >
            Day
          </button>
          <button
            className={cn("relative z-10 text-[13px] font-medium h-8 px-4 rounded-[7px] transition-colors", mobileViewMode === "week" ? "text-foreground" : "text-muted-foreground")}
            onClick={() => { setMobileViewMode("week"); if (navigator.vibrate) navigator.vibrate(10); }}
          >
            Week
          </button>
        </div>
      </div>

      {/* Collapsible Calendar */}
      <motion.div
        className="bg-card rounded-2xl border border-border overflow-hidden mx-1"
        onPanEnd={(_, info) => {
          if (Math.abs(info.offset.y) > 30 && Math.abs(info.offset.y) > Math.abs(info.offset.x)) {
            if (info.offset.y < 0) setCalendarExpanded(false);
            else setCalendarExpanded(true);
          }
          // Month swipe — horizontal
          if (Math.abs(info.offset.x) > 60 && Math.abs(info.offset.x) > Math.abs(info.offset.y) * 1.5) {
            if (info.offset.x > 0 && selectedMonth > 0) { onMonthChange(selectedMonth - 1); if (navigator.vibrate) navigator.vibrate(10); }
            else if (info.offset.x < 0 && selectedMonth < 11) { onMonthChange(selectedMonth + 1); if (navigator.vibrate) navigator.vibrate(10); }
          }
        }}
      >
        {/* Day name headers */}
        <div className="grid grid-cols-7 px-1 pt-2">
          {DAY_NAMES_SHORT.map((d, i) => (
            <div key={i} className="text-center text-[11px] font-medium text-muted-foreground py-1">{d}</div>
          ))}
        </div>

        {/* Calendar grid */}
        <motion.div className="px-1 overflow-hidden" initial={false} animate={{ height: calendarExpanded ? "auto" : undefined }} transition={{ type: "spring", stiffness: 400, damping: 32 }}>
          {(calendarExpanded ? weeks : [weeks[selectedWeekIndex] || weeks[0]]).map((week, wi) => (
            <div key={calendarExpanded ? wi : `collapsed-${wi}`} className="grid grid-cols-7 gap-0.5">
              {week.map((day, di) => {
                if (day === null) return <div key={di} className="h-10" />;

                const isToday = day === today && selectedMonth === currentMonth;
                const isSelected = day === selectedDay;
                const hasMyShift = dayHasMyShift(day);
                const hasOpen = showOpenShifts && dayHasOpenShift(day);
                const weekend = isWeekend(day);

                return (
                  <button
                    key={di}
                    onClick={() => { setSelectedDay(day); if (navigator.vibrate) navigator.vibrate(6); }}
                    className={cn(
                      "min-h-[44px] flex flex-col items-center justify-center transition-all relative",
                      isSelected
                        ? "rounded-full bg-secondary text-secondary-foreground"
                        : isToday
                          ? "rounded-full bg-secondary/15 text-secondary"
                          : weekend
                            ? "text-muted-foreground/60"
                            : "text-foreground",
                      !isSelected && "active:scale-[0.97]"
                    )}
                  >
                    <span className={cn(
                      "text-[13px] leading-none",
                      isSelected ? "font-bold" : isToday ? "font-bold" : hasMyShift ? "font-semibold" : "font-normal"
                    )}>
                      {day}
                    </span>
                    {/* Indicators below the number */}
                    <div className="flex items-center gap-[3px] mt-0.5 h-[5px]">
                      {hasMyShift && !isSelected && (
                        <div className="w-[5px] h-[5px] rounded-full bg-secondary" />
                      )}
                      {hasMyShift && isSelected && (
                        <div className="w-[5px] h-[5px] rounded-full bg-secondary-foreground" />
                      )}
                      {hasOpen && !isSelected && (
                        <div className="w-3 h-[2.5px] rounded-full bg-red-500" />
                      )}
                      {hasOpen && isSelected && (
                        <div className="w-3 h-[2.5px] rounded-full bg-red-300" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </motion.div>

        {/* Collapse handle */}
        <button onClick={() => setCalendarExpanded(prev => !prev)} className="w-full flex items-center justify-center py-2 text-muted-foreground hover:text-foreground transition-colors min-h-[44px]" aria-label={calendarExpanded ? "Collapse calendar" : "Expand calendar"}>
          <motion.div animate={{ rotate: calendarExpanded ? 0 : 180 }} transition={{ type: "spring", stiffness: 500, damping: 30 }}>
            <ChevronUp className="w-4 h-4" />
          </motion.div>
        </button>
      </motion.div>

      {/* Open Shifts banner toggle — prominent, full-width */}
      <div className="pt-3 px-1">
        <button
          onClick={() => setShowOpenShifts(prev => !prev)}
          className={cn(
            "w-full flex items-center justify-between px-4 py-2.5 rounded-xl border transition-all",
            showOpenShifts
              ? "bg-red-500/8 border-red-500/25 ring-1 ring-red-500/10"
              : "bg-muted/30 border-border hover:border-red-500/20"
          )}
        >
          <div className="flex items-center gap-2.5">
            <div className={cn(
              "w-7 h-7 rounded-lg flex items-center justify-center transition-colors",
              showOpenShifts ? "bg-red-500/15 text-red-500" : "bg-muted text-muted-foreground"
            )}>
              <AlertCircle className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className={cn("text-xs font-bold", showOpenShifts ? "text-red-600" : "text-foreground")}>
                Open Shifts
              </p>
              <p className="text-[11px] text-muted-foreground">
                {showOpenShifts ? "Showing available shifts below" : "Tap to see pickup opportunities"}
              </p>
            </div>
          </div>
          <div className={cn(
            "w-10 h-5.5 rounded-full flex items-center transition-all px-0.5",
            showOpenShifts ? "bg-red-500 justify-end" : "bg-muted-foreground/20 justify-start"
          )}>
            <div className="w-4.5 h-4.5 rounded-full bg-white shadow-sm" />
          </div>
        </button>
      </div>

      {/* Week View */}
      {mobileViewMode === "week" && (
        <div className="pt-4 space-y-3">
          <div className="px-1">
            <h3 className="text-base font-bold">
              Week of {monthInfo.short} {weeks[selectedWeekIndex]?.find(d => d !== null) ?? 1}
            </h3>
          </div>
          {(weeks[selectedWeekIndex] || []).map((day) => {
            if (day === null) return null;
            const dayDow = getDayOfWeek(day);

            const myShifts: { shift: ShiftType; assignments: ShiftAssignment[]; isOpen: boolean }[] = [];
            const openShifts: { shift: ShiftType; openSlots: number; assignments: ShiftAssignment[] }[] = [];

            for (const shift of shiftTypes) {
              const key = `${day}-${shift}`;
              const assignments = schedule[key] || [];
              const required = getRequired(shift);
              const myAssignments = assignments.filter(a => a.staffId === selfId);
              if (myAssignments.length > 0) {
                myShifts.push({ shift, assignments: myAssignments, isOpen: assignments.length < required });
              }
              if (showOpenShifts && assignments.length < required) {
                openShifts.push({ shift, openSlots: required - assignments.length, assignments });
              }
            }

            const hasContent = myShifts.length > 0 || openShifts.length > 0;

            return (
              <div key={day} className="space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <button onClick={() => { setSelectedDay(day); setMobileViewMode("day"); }} className={cn("text-sm font-bold hover:text-primary transition-colors", day === selectedDay && "text-primary")}>
                    {DAY_NAMES_FULL[dayDow]}, {monthInfo.short} {day}
                  </button>
                  <span className="text-[11px] text-muted-foreground">
                    {myShifts.length === 0 && openShifts.length === 0 ? "Off" : `${myShifts.length} shift${myShifts.length !== 1 ? "s" : ""}`}
                  </span>
                </div>

                {!hasContent ? (
                  <div className="rounded-lg bg-muted/20 border border-border/50 px-3 py-2 text-xs text-muted-foreground">No shifts</div>
                ) : (
                  <>
                    {/* My shifts — colored left border for shift type */}
                    {myShifts.map(({ shift, assignments, isOpen }) => {
                      const Icon = shiftIcons[shift];
                      return (
                        <div key={shift} className={cn("rounded-lg border border-l-[3px] px-3 py-2", shiftBgColor[shift], shiftAccentColor[shift])}>
                          <div className="flex items-center gap-2 mb-1">
                            <div className={cn("w-5 h-5 rounded flex items-center justify-center", shiftIconColor[shift])}>
                              <Icon className="w-3 h-3" />
                            </div>
                            <span className="text-xs font-bold">{shift}</span>
                            <span className="text-[11px] text-muted-foreground">{shiftTimeLabel(shift)}</span>
                            {isOpen && <Badge variant="destructive" className="text-[11px] h-4 ml-auto">Open</Badge>}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {assignments.map((a, i) => (
                              <span key={i} className={cn("text-[11px] font-medium px-1.5 py-0.5 rounded", a.staffId === selfId ? "bg-primary/15 text-primary font-bold" : roleColorMap[a.role])}>
                                {a.staffName.split(" ").pop()}{a.staffId === selfId ? " (You)" : ""}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}

                    {/* Open shifts — bold red cards */}
                    {openShifts.length > 0 && openShifts.map(({ shift, openSlots }) => {
                      const Icon = shiftIcons[shift];
                      const isPrem = premiumKeys.has(`${day}-${shift}`);
                      const value = estimateShiftValue(selfId, shift, isPrem);
                      return (
                        <div key={`open-${shift}`} className="rounded-lg border-2 border-red-500/25 bg-red-500/[0.06] px-3 py-2 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded flex items-center justify-center bg-red-500/15 text-red-500">
                              <Icon className="w-3 h-3" />
                            </div>
                            <div>
                              <span className="text-xs font-bold text-red-600">{shift}</span>
                              <span className="text-[11px] text-red-500/60 ml-1.5">{openSlots} open</span>
                            </div>
                            {value && (
                              <span className="text-[11px] font-bold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                                ~{value}
                              </span>
                            )}
                          </div>
                          <button onClick={() => onShiftClick?.(day, shift, selfId, "", "MD" as Role)} className="text-[11px] font-semibold text-secondary-foreground bg-secondary px-2.5 py-1 rounded-full hover:bg-secondary/90 active:scale-[0.97] transition-all">
                            Pick Up
                          </button>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Day Detail — Agenda View */}
      {mobileViewMode === "day" && (
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedDay}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ type: "spring", stiffness: 500, damping: 35 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.3}
            onDragEnd={handleDragEnd}
            className="pt-4 space-y-3 touch-pan-y"
          >
            {/* Day heading */}
            <div className="px-1">
              <h3 className="text-base font-bold">
                {DAY_NAMES_FULL[dow]}, {monthInfo.short} {selectedDay}
              </h3>
              <p className="text-xs text-muted-foreground">
                {myDayShifts.length === 0 && (!showOpenShifts || openDayShifts.length === 0)
                  ? "No shifts scheduled"
                  : myDayShifts.length > 0
                    ? `${myDayShifts.length} shift${myDayShifts.length !== 1 ? "s" : ""}`
                    : "No shifts — open shifts available"
                }
              </p>
            </div>

            {/* Empty state */}
            {myDayShifts.length === 0 && (!showOpenShifts || openDayShifts.length === 0) ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Sun className="w-8 h-8 mb-2 opacity-30" />
                <p className="text-sm font-medium">Day off</p>
                <p className="text-xs">No shifts scheduled</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {/* My shift cards — colored left accent border */}
                {myDayShifts.map(({ shift, assignments, required, isOpen }) => {
                  const Icon = shiftIcons[shift];
                  const key = `${selectedDay}-${shift}`;
                  const isOnTradeBlock = tradeBlockKeys.has(key);
                  const isPremium = premiumKeys.has(key);

                  return (
                    <div
                      key={shift}
                      className={cn(
                        "rounded-xl border border-l-4 p-3.5 transition-colors",
                        shiftBgColor[shift],
                        shiftAccentColor[shift],
                      )}
                    >
                      {/* Shift header with icon, name, time */}
                      <div className="flex items-center justify-between mb-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", shiftIconColor[shift])}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-bold">{shift}</p>
                            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                              <Clock className="w-3 h-3" />
                              {shiftTimeLabelFull(shift)}
                              <span className="text-[11px] opacity-60">({shiftDurationHours[shift]}h)</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {isPremium && (
                            <Badge variant="secondary" className="text-[11px] h-5 gap-0.5 bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                              <DollarSign className="w-2.5 h-2.5" />Incentive
                            </Badge>
                          )}
                          {isOnTradeBlock && !isPremium && (
                            <Badge variant="secondary" className="text-[11px] h-5 gap-0.5">
                              <Repeat2 className="w-2.5 h-2.5" />Tradeable
                            </Badge>
                          )}
                          {isOpen && (
                            <Badge variant="destructive" className="text-[11px] h-5">
                              {required - assignments.length} open
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* Staff list */}
                      <div className="space-y-1.5">
                        {assignments.map((a, i) => (
                          <LongPressStaffRow
                            key={i}
                            assignment={a}
                            isSelf={a.staffId === selfId}
                            canTrade={false}
                            selfId={selfId}
                            onTrade={() => onShiftClick?.(selectedDay, shift, a.staffId, a.staffName, a.role)}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}

                {/* Open Shifts Section — bold, unmissable */}
                {showOpenShifts && openDayShifts.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 400, damping: 30, delay: 0.05 }}
                    className="space-y-2.5"
                  >
                    <div className="flex items-center gap-2 px-1 pt-1">
                      <div className="h-px flex-1 bg-red-500/20" />
                      <span className="text-[11px] font-bold text-red-500 uppercase tracking-wider flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        Available to Pick Up
                      </span>
                      <div className="h-px flex-1 bg-red-500/20" />
                    </div>

                    {openDayShifts.map(({ shift, assignments, openSlots }) => {
                      const Icon = shiftIcons[shift];
                      const key = `${selectedDay}-${shift}`;
                      const isPremium = premiumKeys.has(key);
                      const alreadyOnShift = assignments.some(a => a.staffId === selfId);

                      // Overlap detection
                      const myShiftsOnDay: ShiftType[] = [];
                      for (const s of shiftTypes) {
                        const dayAssignments = schedule[`${selectedDay}-${s}`] || [];
                        if (dayAssignments.some(a => a.staffId === selfId)) myShiftsOnDay.push(s);
                      }
                      const availability = myShiftsOnDay.length > 0
                        ? getAvailableHours(shift, myShiftsOnDay)
                        : { availableStart: 0, availableEnd: 0, hours: shiftDurationHours[shift], isPartial: false };
                      const isBlocked = availability === null;
                      const isPartial = availability?.isPartial ?? false;

                      // Estimate value based on available hours
                      const me = staffMembers.find(s => s.id === selfId);
                      const availHours = availability?.hours ?? 0;
                      const baseValue = me?.hourlyRate ? me.hourlyRate * availHours : 0;
                      const value = baseValue > 0 ? `$${Math.round(isPremium ? baseValue * 1.25 : baseValue).toLocaleString()}` : null;

                      return (
                        <div
                          key={`open-${shift}`}
                          className={cn(
                            "rounded-xl border-2 p-4 transition-colors",
                            isBlocked
                              ? "border-muted-foreground/20 bg-muted/10 opacity-60"
                              : "border-red-500/30 bg-gradient-to-br from-red-500/[0.06] to-red-500/[0.02]"
                          )}
                        >
                          {/* Header */}
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2.5">
                              <div className={cn(
                                "w-9 h-9 rounded-lg flex items-center justify-center",
                                isBlocked ? "bg-muted text-muted-foreground" : "bg-red-500/15 text-red-500"
                              )}>
                                <Icon className="w-4.5 h-4.5" />
                              </div>
                              <div>
                                <p className={cn("text-sm font-bold", isBlocked ? "text-muted-foreground" : "text-red-600")}>{shift}</p>
                                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                  <Clock className="w-3 h-3" />
                                  {shiftTimeLabelFull(shift)}
                                  <span className="text-[11px] opacity-60">({shiftDurationHours[shift]}h)</span>
                                </div>
                              </div>
                            </div>
                            <Badge className={cn(
                              "text-[11px] h-5.5 px-2",
                              isBlocked
                                ? "bg-muted text-muted-foreground border-muted hover:bg-muted"
                                : "bg-red-500 text-white border-red-500 hover:bg-red-500"
                            )}>
                              {openSlots} {openSlots === 1 ? "slot" : "slots"} open
                            </Badge>
                          </div>

                          {/* Overlap warning */}
                          {isBlocked && (
                            <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                              <p className="text-[11px] text-amber-700 font-medium">
                                Conflicts with your {myShiftsOnDay.join(" & ")} shift — no available hours
                              </p>
                            </div>
                          )}

                          {/* Partial overlap info */}
                          {isPartial && availability && (
                            <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-lg bg-amber-500/8 border border-amber-500/15">
                              <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              <p className="text-[11px] text-amber-700">
                                Overlap with your {myShiftsOnDay.join(" & ")} — you can cover <span className="font-bold">{formatHour(availability.availableStart)} – {formatHour(availability.availableEnd)}</span> ({availability.hours}h)
                              </p>
                            </div>
                          )}

                          {/* Estimated value */}
                          {!isBlocked && value && (
                            <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-lg bg-emerald-500/[0.08] border border-emerald-500/15">
                              <DollarSign className="w-4 h-4 text-emerald-600" />
                              <div>
                                <p className="text-sm font-bold text-emerald-700">~{value}</p>
                                <p className="text-[11px] text-emerald-600/70">
                                  {isPartial ? `${availHours}h available` : "Full shift"}{isPremium ? " (incl. 25% premium)" : ""}
                                </p>
                              </div>
                            </div>
                          )}

                          {/* Currently staffed */}
                          {!isBlocked && assignments.length > 0 && (
                            <div className="mb-3">
                              <p className="text-[11px] text-muted-foreground mb-1.5 font-medium">Currently staffed:</p>
                              <div className="flex flex-wrap gap-1">
                                {assignments.map((a, i) => (
                                  <span key={i} className={cn("text-[11px] font-medium px-1.5 py-0.5 rounded", a.staffId === selfId ? "bg-primary/15 text-primary font-bold" : roleColorMap[a.role])}>
                                    {a.staffName.split(" ").pop()}{a.staffId === selfId ? " (You)" : ""}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Pick Up CTA */}
                          {!isBlocked && !alreadyOnShift && (
                            <button
                              onClick={() => onShiftClick?.(selectedDay, shift, selfId, "", "MD" as Role)}
                              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-secondary text-secondary-foreground text-sm font-semibold hover:bg-secondary/90 active:scale-[0.97] transition-all shadow-sm"
                            >
                              <HandHelping className="w-4 h-4" />
                              {isPartial && availability
                                ? `Cover ${formatHour(availability.availableStart)} – ${formatHour(availability.availableEnd)} (${availability.hours}h)`
                                : "Pick Up This Shift"}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </motion.div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
};

export default MobileScheduleView;
