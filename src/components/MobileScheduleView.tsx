import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence, PanInfo } from "framer-motion";
import {
  ChevronLeft, ChevronRight, ChevronUp, Sun, Moon, Sunset, Phone, Repeat2, DollarSign, Search, X,
  AlertCircle, HandHelping,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  shiftTypes, getDayOfWeek, isWeekend,
  roleColorMap,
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
      // Trigger haptic if available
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
    // Show a brief hint that long-press is needed
    setShowHint(true);
    setTimeout(() => setShowHint(false), 1500);
  }, [canTrade]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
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
        isSelf
          ? "bg-primary/10 ring-1 ring-primary/20"
          : "bg-background/60",
        canTrade && "cursor-pointer",
        pressing && "scale-[0.97] bg-accent/40"
      )}
    >
      {/* Avatar with radial progress ring */}
      <div className="relative shrink-0" style={{ width: PROGRESS_RING_SIZE, height: PROGRESS_RING_SIZE }}>
        {/* SVG progress ring */}
        <AnimatePresence>
          {pressing && (
            <motion.svg
              className="absolute inset-0 -rotate-90 pointer-events-none"
              width={PROGRESS_RING_SIZE}
              height={PROGRESS_RING_SIZE}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {/* Track */}
              <circle
                cx={PROGRESS_RING_SIZE / 2}
                cy={PROGRESS_RING_SIZE / 2}
                r={PROGRESS_RING_RADIUS}
                fill="none"
                className="stroke-primary/15"
                strokeWidth={PROGRESS_RING_STROKE}
              />
              {/* Progress */}
              <motion.circle
                cx={PROGRESS_RING_SIZE / 2}
                cy={PROGRESS_RING_SIZE / 2}
                r={PROGRESS_RING_RADIUS}
                fill="none"
                className="stroke-primary"
                strokeWidth={PROGRESS_RING_STROKE}
                strokeLinecap="round"
                strokeDasharray={PROGRESS_RING_CIRCUMFERENCE}
                initial={{ strokeDashoffset: PROGRESS_RING_CIRCUMFERENCE }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: LONG_PRESS_DURATION / 1000, ease: "linear" }}
              />
            </motion.svg>
          )}
        </AnimatePresence>
        {/* Avatar circle */}
        <div className={cn(
          "absolute inset-0 m-auto w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold",
          isSelf
            ? "bg-primary text-primary-foreground"
            : roleColorMap[a.role]
        )}>
          {a.staffName.split(" ").map(n => n[0]).join("")}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm font-semibold truncate", isSelf && "text-primary")}>
          {a.staffName}
          {isSelf && <span className="text-[10px] font-normal text-primary/70 ml-1">(You)</span>}
        </p>
        <p className="text-[11px] text-muted-foreground">{a.role}</p>
      </div>
      {canTrade && !showHint && (
        <Repeat2 className="w-4 h-4 text-muted-foreground/40 shrink-0" />
      )}
      {/* Long-press hint */}
      <AnimatePresence>
        {showHint && canTrade && !pressing && (
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="text-[10px] font-medium text-primary shrink-0 flex items-center gap-1"
          >
            <Repeat2 className="w-3 h-3" />
            Hold to trade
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
  const today = 6; // March 6, 2026
  const currentMonth = 2;

  const [showOpenShifts, setShowOpenShifts] = useState(false);
  const [mobileViewMode, setMobileViewMode] = useState<"day" | "week">(initialViewMode);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [calendarExpanded, setCalendarExpanded] = useState(true);

  const [activeShiftFilters, setActiveShiftFilters] = useState<Set<ShiftType>>(new Set(shiftTypes));

  const toggleShiftFilter = (shift: ShiftType) => {
    setActiveShiftFilters(prev => {
      const next = new Set(prev);
      if (next.has(shift)) {
        if (next.size > 1) next.delete(shift);
      } else {
        next.add(shift);
      }
      return next;
    });
  };

  const [selectedDay, setSelectedDay] = useState(
    selectedMonth === currentMonth ? today : 1
  );

  // Reset selected day when month changes
  useEffect(() => {
    setSelectedDay(selectedMonth === currentMonth ? today : 1);
  }, [selectedMonth]);

  // Build week rows for the month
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

  // Which week contains the selected day
  const selectedWeekIndex = useMemo(() => {
    return weeks.findIndex(week => week.includes(selectedDay));
  }, [weeks, selectedDay]);

  const getRequired = (shift: ShiftType) => (shift === "Mid" ? 2 : shift === "On-Call" ? 1 : 3);

  // Check if a day has MY shifts
  const dayHasMyShift = (day: number) => {
    for (const shift of shiftTypes) {
      if (!activeShiftFilters.has(shift)) continue;
      const assignments = schedule[`${day}-${shift}`] || [];
      if (assignments.some(a => a.staffId === selfId)) return true;
    }
    return false;
  };

  // Check if a day has open (understaffed) shifts
  const dayHasOpenShift = (day: number) => {
    for (const shift of shiftTypes) {
      if (!activeShiftFilters.has(shift)) continue;
      const assignments = schedule[`${day}-${shift}`] || [];
      const required = getRequired(shift);
      if (assignments.length < required) return true;
    }
    return false;
  };

  // My shifts for the selected day (always shown)
  const myDayShifts = useMemo(() => {
    const result: { shift: ShiftType; assignments: ShiftAssignment[]; required: number; isOpen: boolean }[] = [];
    for (const shift of shiftTypes) {
      if (!activeShiftFilters.has(shift)) continue;
      const key = `${selectedDay}-${shift}`;
      const allAssignments = schedule[key] || [];
      const required = getRequired(shift);
      const myAssignments = allAssignments.filter(a => a.staffId === selfId);
      if (myAssignments.length === 0) continue;
      result.push({ shift, assignments: myAssignments, required, isOpen: allAssignments.length < required });
    }
    return result;
  }, [selectedDay, schedule, selfId, activeShiftFilters]);

  // Open shifts for the selected day (shown when layer is on)
  const openDayShifts = useMemo(() => {
    const result: { shift: ShiftType; assignments: ShiftAssignment[]; required: number; openSlots: number }[] = [];
    const query = searchQuery.toLowerCase().trim();
    for (const shift of shiftTypes) {
      if (!activeShiftFilters.has(shift)) continue;
      const key = `${selectedDay}-${shift}`;
      const allAssignments = schedule[key] || [];
      const required = getRequired(shift);
      const openSlots = required - allAssignments.length;
      if (openSlots <= 0) continue;
      let filtered = allAssignments;
      if (query) {
        filtered = filtered.filter(a =>
          a.staffName.toLowerCase().includes(query) ||
          a.role.toLowerCase().includes(query) ||
          shift.toLowerCase().includes(query)
        );
        if (filtered.length === 0 && !shift.toLowerCase().includes(query)) continue;
      }
      result.push({ shift, assignments: filtered, required, openSlots });
    }
    return result;
  }, [selectedDay, schedule, selfId, activeShiftFilters, searchQuery]);

  const dow = getDayOfWeek(selectedDay);

  // Swipe handler for day navigation
  const handleDragEnd = (_: any, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 50) {
      if (info.offset.x > 0 && selectedDay > 1) {
        setSelectedDay(d => d - 1);
      } else if (info.offset.x < 0 && selectedDay < daysInMonth) {
        setSelectedDay(d => d + 1);
      }
    }
  };

  return (
    <div className="space-y-0">
      {/* Month Header + Controls */}
      <div className="flex items-center justify-between px-1 pb-1.5">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onMonthChange(Math.max(0, selectedMonth - 1))} disabled={selectedMonth === 0}>
          <ChevronLeft className="w-5 h-5" />
        </Button>
        {searchOpen ? (
          <div className="relative flex-1 mx-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search provider..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 pl-9 pr-8 text-sm rounded-full"
              autoFocus
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => { setSearchQuery(""); setSearchOpen(false); }}
              className="absolute right-0.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full"
              aria-label="Close search"
            >
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        ) : (
          <h2 className="text-lg font-bold tracking-tight">{monthInfo.label} 2026</h2>
        )}
        <div className="flex items-center gap-0.5">
          {!searchOpen && (
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSearchOpen(true)} aria-label="Search providers">
              <Search className="w-4 h-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onMonthChange(Math.min(11, selectedMonth + 1))} disabled={selectedMonth === 11}>
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Controls row */}
      <div className="flex items-center justify-between px-2 pb-2">
        {/* Open Shifts layer toggle */}
        <button
          onClick={() => setShowOpenShifts(prev => !prev)}
          className={cn(
            "flex items-center gap-1.5 text-[11px] font-semibold h-7 px-3 rounded-full transition-all border",
            showOpenShifts
              ? "bg-red-500/10 text-red-600 border-red-500/30 ring-1 ring-red-500/20"
              : "bg-muted/40 text-muted-foreground border-border hover:text-foreground hover:border-red-500/30"
          )}
        >
          <AlertCircle className="w-3 h-3" />
          Open Shifts
          {showOpenShifts && (
            <X className="w-2.5 h-2.5 ml-0.5 opacity-60" />
          )}
        </button>
        <div className="flex rounded-lg border border-border p-0.5">
          <Button
            variant={mobileViewMode === "day" ? "default" : "ghost"}
            size="sm"
            className="text-[11px] h-6 px-2.5"
            onClick={() => setMobileViewMode("day")}
          >
            Day
          </Button>
          <Button
            variant={mobileViewMode === "week" ? "default" : "ghost"}
            size="sm"
            className="text-[11px] h-6 px-2.5"
            onClick={() => setMobileViewMode("week")}
          >
            Week
          </Button>
        </div>
      </div>

      {/* Shift Type Filter Chips */}
      <div className="flex justify-center gap-1 pb-2 px-1">
        {shiftTypes.map((shift) => {
          const Icon = shiftIcons[shift];
          const active = activeShiftFilters.has(shift);
          return (
            <button
              key={shift}
              onClick={() => toggleShiftFilter(shift)}
              className={cn(
                "flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-all border",
                active
                  ? shiftBgColor[shift]
                  : "bg-muted/30 border-transparent text-muted-foreground opacity-50"
              )}
            >
              <Icon className="w-3 h-3" />
              {shift}
            </button>
          );
        })}
      </div>

      {/* Calendar legend */}
      <div className="flex items-center justify-center gap-4 pb-1.5 px-2">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm bg-secondary/20 ring-1 ring-secondary/30" />
          <span className="text-[10px] text-muted-foreground">Your shifts</span>
        </div>
        {showOpenShifts && (
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-1.5"
          >
            <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <span className="text-[10px] text-muted-foreground">Open shifts</span>
          </motion.div>
        )}
      </div>

      {/* Collapsible Calendar */}
      <motion.div
        className="bg-card rounded-xl border border-border overflow-hidden"
        onPanEnd={(_, info) => {
          if (Math.abs(info.offset.y) > 30 && Math.abs(info.offset.y) > Math.abs(info.offset.x)) {
            if (info.offset.y < 0) setCalendarExpanded(false);
            else setCalendarExpanded(true);
          }
        }}
      >
        {/* Day name headers */}
        <div className="grid grid-cols-7 px-2 pt-2">
          {DAY_NAMES_SHORT.map((d, i) => (
            <div key={i} className="text-center text-[10px] font-semibold text-muted-foreground uppercase tracking-wider py-1">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar grid — full month or selected week only */}
        <motion.div
          className="px-2 overflow-hidden"
          initial={false}
          animate={{ height: calendarExpanded ? "auto" : undefined }}
          transition={{ duration: 0.25, ease: "easeInOut" }}
        >
          {(calendarExpanded ? weeks : [weeks[selectedWeekIndex] || weeks[0]]).map((week, wi) => (
            <div key={calendarExpanded ? wi : `collapsed-${wi}`} className="grid grid-cols-7 gap-0.5">
              {week.map((day, di) => {
                if (day === null) {
                  return <div key={di} className="h-10" />;
                }
                const isToday = day === today && selectedMonth === currentMonth;
                const isSelected = day === selectedDay;
                const hasMyShift = dayHasMyShift(day);
                const hasOpen = showOpenShifts && dayHasOpenShift(day);
                const weekend = isWeekend(day);

                return (
                  <button
                    key={di}
                    onClick={() => setSelectedDay(day)}
                    className={cn(
                      "h-10 flex flex-col items-center justify-center rounded-xl transition-all relative",
                      isSelected
                        ? "bg-secondary text-secondary-foreground shadow-sm"
                        : hasMyShift
                          ? "bg-secondary/15 text-secondary"
                          : isToday
                            ? "bg-muted/60 text-foreground"
                            : weekend
                              ? "text-muted-foreground"
                              : "text-foreground",
                      !isSelected && "active:scale-95"
                    )}
                  >
                    <span className={cn(
                      "text-sm",
                      isSelected || hasMyShift || isToday ? "font-bold" : "font-medium"
                    )}>
                      {day}
                    </span>
                    {/* Dual indicator dots */}
                    {!isSelected && (hasMyShift || hasOpen) && (
                      <div className="absolute bottom-1 flex items-center gap-0.5">
                        {hasMyShift && (
                          <div className="w-1 h-1 rounded-full bg-secondary" />
                        )}
                        {hasOpen && (
                          <div className="w-1 h-1 rounded-full bg-red-500" />
                        )}
                      </div>
                    )}
                    {isSelected && (hasMyShift || hasOpen) && (
                      <div className="absolute bottom-1 flex items-center gap-0.5">
                        {hasMyShift && (
                          <div className="w-1 h-1 rounded-full bg-secondary-foreground" />
                        )}
                        {hasOpen && (
                          <div className="w-1 h-1 rounded-full bg-red-300" />
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </motion.div>

        {/* Swipe handle / tap to toggle */}
        <button
          onClick={() => setCalendarExpanded(prev => !prev)}
          className="w-full flex items-center justify-center py-1.5 text-muted-foreground hover:text-foreground transition-colors"
          aria-label={calendarExpanded ? "Collapse calendar" : "Expand calendar"}
        >
          <motion.div
            animate={{ rotate: calendarExpanded ? 0 : 180 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronUp className="w-4 h-4" />
          </motion.div>
        </button>
      </motion.div>

      {/* Week View — shows all days of the selected week */}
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

            // My shifts for this day
            const myShifts: { shift: ShiftType; assignments: ShiftAssignment[]; isOpen: boolean }[] = [];
            const openShifts: { shift: ShiftType; openSlots: number; assignments: ShiftAssignment[] }[] = [];

            for (const shift of shiftTypes) {
              if (!activeShiftFilters.has(shift)) continue;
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
                  <button
                    onClick={() => { setSelectedDay(day); setMobileViewMode("day"); }}
                    className={cn(
                      "text-sm font-bold hover:text-primary transition-colors",
                      day === selectedDay && "text-primary"
                    )}
                  >
                    {DAY_NAMES_FULL[dayDow]}, {monthInfo.short} {day}
                  </button>
                  <span className="text-[11px] text-muted-foreground">
                    {myShifts.length === 0 && openShifts.length === 0 ? "Off" : `${myShifts.length} shift${myShifts.length !== 1 ? "s" : ""}`}
                  </span>
                </div>

                {!hasContent ? (
                  <div className="rounded-lg bg-muted/20 border border-border/50 px-3 py-2 text-xs text-muted-foreground">
                    No shifts
                  </div>
                ) : (
                  <>
                    {myShifts.map(({ shift, assignments, isOpen }) => {
                      const Icon = shiftIcons[shift];
                      return (
                        <div key={shift} className={cn("rounded-lg border px-3 py-2", shiftBgColor[shift])}>
                          <div className="flex items-center gap-2 mb-1">
                            <div className={cn("w-5 h-5 rounded flex items-center justify-center", shiftIconColor[shift])}>
                              <Icon className="w-3 h-3" />
                            </div>
                            <span className="text-xs font-bold">{shift}</span>
                            <span className="text-[10px] text-muted-foreground">{shiftTimeLabel(shift)}</span>
                            {isOpen && <Badge variant="destructive" className="text-[8px] h-4 ml-auto">Open</Badge>}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {assignments.map((a, i) => {
                              const isSelf = a.staffId === selfId;
                              return (
                                <span
                                  key={i}
                                  className={cn(
                                    "text-[10px] font-medium px-1.5 py-0.5 rounded",
                                    isSelf ? "bg-primary/15 text-primary font-bold" : roleColorMap[a.role]
                                  )}
                                >
                                  {a.staffName.split(" ").pop()}{isSelf ? " (You)" : ""}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                    {openShifts.length > 0 && (
                      <div className="space-y-1">
                        {openShifts.map(({ shift, openSlots }) => {
                          const Icon = shiftIcons[shift];
                          return (
                            <div key={`open-${shift}`} className="rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-5 h-5 rounded flex items-center justify-center bg-red-500/15 text-red-500">
                                  <Icon className="w-3 h-3" />
                                </div>
                                <span className="text-xs font-semibold text-red-600">{shift}</span>
                                <span className="text-[10px] text-red-500/70">{openSlots} open</span>
                              </div>
                              <button
                                onClick={() => onShiftClick?.(day, shift, selfId, "", "MD" as Role)}
                                className="text-[10px] font-bold text-red-600 bg-red-500/10 px-2 py-0.5 rounded-full hover:bg-red-500/20 transition-colors"
                              >
                                Pick Up
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Selected Day Detail — Agenda View (day mode only) */}
      {mobileViewMode === "day" && (
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedDay}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.1}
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

            {/* My Shifts */}
            {myDayShifts.length === 0 && (!showOpenShifts || openDayShifts.length === 0) ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Sun className="w-8 h-8 mb-2 opacity-30" />
                <p className="text-sm font-medium">Day off</p>
                <p className="text-xs">No shifts scheduled</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {/* My shift cards */}
                {myDayShifts.map(({ shift, assignments, required, isOpen }) => {
                  const Icon = shiftIcons[shift];
                  const key = `${selectedDay}-${shift}`;
                  const isOnTradeBlock = tradeBlockKeys.has(key);
                  const isPremium = premiumKeys.has(key);

                  return (
                    <div
                      key={shift}
                      className={cn(
                        "rounded-xl border p-3.5 transition-colors",
                        shiftBgColor[shift],
                      )}
                    >
                      {/* Shift header */}
                      <div className="flex items-center justify-between mb-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", shiftIconColor[shift])}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-bold">{shift}</p>
                            <p className="text-[11px] text-muted-foreground">{shiftTimeLabel(shift)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {isPremium && (
                            <Badge variant="secondary" className="text-[9px] h-5 gap-0.5 bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                              <DollarSign className="w-2.5 h-2.5" />Incentive
                            </Badge>
                          )}
                          {isOnTradeBlock && !isPremium && (
                            <Badge variant="secondary" className="text-[9px] h-5 gap-0.5">
                              <Repeat2 className="w-2.5 h-2.5" />Tradeable
                            </Badge>
                          )}
                          {isOpen && (
                            <Badge variant="destructive" className="text-[9px] h-5">
                              {required - assignments.length} open
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* Staff list */}
                      <div className="space-y-1.5">
                        {assignments.map((a, i) => {
                          const isSelf = a.staffId === selfId;
                          return (
                            <LongPressStaffRow
                              key={i}
                              assignment={a}
                              isSelf={isSelf}
                              canTrade={false}
                              selfId={selfId}
                              onTrade={() => onShiftClick?.(selectedDay, shift, a.staffId, a.staffName, a.role)}
                            />
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {/* Open Shifts Section — layered below my shifts */}
                {showOpenShifts && openDayShifts.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: 0.05 }}
                    className="space-y-2"
                  >
                    <div className="flex items-center gap-2 px-1 pt-1">
                      <div className="h-px flex-1 bg-red-500/15" />
                      <span className="text-[10px] font-bold text-red-500/70 uppercase tracking-wider flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        Available to Pick Up
                      </span>
                      <div className="h-px flex-1 bg-red-500/15" />
                    </div>

                    {openDayShifts.map(({ shift, assignments, openSlots }) => {
                      const Icon = shiftIcons[shift];
                      const key = `${selectedDay}-${shift}`;
                      const isPremium = premiumKeys.has(key);
                      const alreadyOnShift = assignments.some(a => a.staffId === selfId);

                      return (
                        <div
                          key={`open-${shift}`}
                          className="rounded-xl border border-red-500/20 bg-red-500/[0.04] p-3.5 transition-colors"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-red-500/10 text-red-500">
                                <Icon className="w-4 h-4" />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-red-600">{shift}</p>
                                <p className="text-[11px] text-muted-foreground">{shiftTimeLabel(shift)}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              {isPremium && (
                                <Badge variant="secondary" className="text-[9px] h-5 gap-0.5 bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                                  <DollarSign className="w-2.5 h-2.5" />Incentive
                                </Badge>
                              )}
                              <Badge className="text-[9px] h-5 bg-red-500/10 text-red-600 border-red-500/20 hover:bg-red-500/10">
                                {openSlots} open
                              </Badge>
                            </div>
                          </div>

                          {/* Currently staffed */}
                          {assignments.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-2.5">
                              {assignments.map((a, i) => (
                                <span
                                  key={i}
                                  className={cn(
                                    "text-[10px] font-medium px-1.5 py-0.5 rounded",
                                    a.staffId === selfId ? "bg-primary/15 text-primary font-bold" : roleColorMap[a.role]
                                  )}
                                >
                                  {a.staffName.split(" ").pop()}{a.staffId === selfId ? " (You)" : ""}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Pick Up CTA */}
                          {!alreadyOnShift && (
                            <button
                              onClick={() => onShiftClick?.(selectedDay, shift, selfId, "", "MD" as Role)}
                              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-red-500/10 text-red-600 text-xs font-bold hover:bg-red-500/20 active:scale-[0.98] transition-all"
                            >
                              <HandHelping className="w-3.5 h-3.5" />
                              Pick Up This Shift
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
