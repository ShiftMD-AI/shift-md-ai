import { useState, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import {
  ChevronLeft, ChevronRight, Sun, Moon, Sunset, Phone, User, Repeat2, Eye, DollarSign, AlertCircle, Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  staffMembers, buildMockSchedule, shiftTypes, dayNames,
  getDayOfWeek, isWeekend, roleColorMap, shiftColorMap,
  tradingBlock,
  type ShiftType, type ShiftAssignment, type Role,
} from "@/lib/mockData";
import TradeProposalDialog from "@/components/TradeProposalDialog";
import CoverageRequestDialog from "@/components/CoverageRequestDialog";
import ScheduleExportButton from "@/components/ScheduleExportButton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import ScheduleFilters, { type ScheduleFilterState, defaultFilters, hasActiveFilters } from "@/components/ScheduleFilters";
import { useIsMobile } from "@/hooks/use-mobile";
import MobileScheduleView from "@/components/MobileScheduleView";
import ProviderActionItems from "@/components/ProviderActionItems";

const SELF_ID = "1";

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

const NOW = new Date();
const CURRENT_MONTH = NOW.getMonth(); // 0-indexed
const CURRENT_YEAR = NOW.getFullYear();

type ShowMode = "my-schedule" | "full-schedule";

const shiftLabel = (shift: ShiftType) => {
  switch (shift) {
    case "Morning": return "8a-4p";
    case "Mid": return "12p-12a";
    case "Evening": return "4p-12a";
    case "On-Call": return "10p-6a";
  }
};

interface TradeTarget {
  day: number;
  shift: ShiftType;
  staffId: string;
  staffName: string;
  role: Role;
}

const MAX_VISIBLE_LINES = 4;

interface DayCellAssignmentsProps {
  visibleAssignments: { shift: ShiftType; assignment: ShiftAssignment }[];
  day: number;
  showMode: ShowMode;
  schedule: Record<string, ShiftAssignment[]>;
  tradeBlockKeys: Set<string>;
  premiumKeys: Set<string>;
  onShiftClick: (day: number, shift: ShiftType, staffId: string, staffName: string, role: Role) => void;
  dayAssignments: { shift: ShiftType; assignment: ShiftAssignment }[];
}

const DayCellAssignments = ({
  visibleAssignments, day, showMode, schedule, tradeBlockKeys, premiumKeys, onShiftClick, dayAssignments,
}: DayCellAssignmentsProps) => {
  const [expanded, setExpanded] = useState(false);
  const truncated = !expanded && visibleAssignments.length > MAX_VISIBLE_LINES;
  const shown = truncated ? visibleAssignments.slice(0, MAX_VISIBLE_LINES) : visibleAssignments;
  const remaining = visibleAssignments.length - MAX_VISIBLE_LINES;

  return (
    <div className="space-y-px">
      {shown.map(({ shift, assignment: a }, i) => {
        const isSelf = a.staffId === SELF_ID;
        const canTrade = !isSelf && showMode === "full-schedule";
        const lastName = a.staffName.split(" ").pop() || a.staffName;
        const key = `${day}-${shift}`;
        const isOnTradeBlock = tradeBlockKeys.has(key);
        const isPremium = premiumKeys.has(key);

        return (
          <TooltipProvider key={`${shift}-${a.staffId}-${i}`} delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  onClick={() => canTrade && onShiftClick(day, shift, a.staffId, a.staffName, a.role)}
                  className={cn(
                    "text-[10px] leading-tight font-medium px-1 py-0.5 rounded truncate flex items-center gap-0.5",
                    isSelf
                      ? "bg-primary/15 text-primary font-bold ring-1 ring-primary/25"
                      : roleColorMap[a.role],
                    canTrade && "cursor-pointer hover:ring-1 hover:ring-secondary/40 transition-all",
                    isOnTradeBlock && !isSelf && "ring-1 ring-secondary/30",
                  )}
                >
                  {isSelf ? (
                    <>{lastName} ({shiftLabel(shift)})</>
                  ) : showMode === "full-schedule" ? (
                    <>{lastName} ({shiftLabel(shift)})</>
                  ) : (
                    <>{shift} ({shiftLabel(shift)})</>
                  )}
                  {isPremium && <DollarSign className="w-2.5 h-2.5 text-emerald-500 shrink-0" />}
                  {isOnTradeBlock && !isPremium && <Repeat2 className="w-2.5 h-2.5 text-secondary shrink-0" />}
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="text-xs">
                <p className="font-semibold">{a.staffName}</p>
                <p className="text-muted-foreground">{a.role} · {shift} ({shiftLabel(shift)})</p>
                {a.location && <p className="text-muted-foreground">{a.location}</p>}
                {isOnTradeBlock && <p className="text-[10px] text-secondary mt-0.5">📋 On the Trade Block</p>}
                {isPremium && <p className="text-[10px] text-emerald-500 mt-0.5">💰 Premium / Incentive</p>}
                {canTrade && <p className="text-[10px] text-muted-foreground mt-0.5">Click to propose trade</p>}
                {isSelf && <p className="text-[10px] text-muted-foreground mt-0.5">This is you</p>}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        );
      })}
      {truncated && (
        <button
          onClick={(e) => { e.stopPropagation(); setExpanded(true); }}
          className="text-[10px] text-primary hover:underline font-medium px-1 py-0.5"
        >
          +{remaining} more
        </button>
      )}
      {expanded && visibleAssignments.length > MAX_VISIBLE_LINES && (
        <button
          onClick={(e) => { e.stopPropagation(); setExpanded(false); }}
          className="text-[10px] text-muted-foreground hover:underline font-medium px-1 py-0.5"
        >
          show less
        </button>
      )}
      {/* Open shift indicator removed — now shown as red clickable buttons below */}
    </div>
  );
};

const ProviderCalendarView = () => {
  const isMobile = useIsMobile();
  const [selectedMonth, setSelectedMonth] = useState(CURRENT_MONTH);
  const [showMode, setShowMode] = useState<ShowMode>("my-schedule");
  const [schedule] = useState(() => buildMockSchedule());
  const [tradeTarget, setTradeTarget] = useState<TradeTarget | undefined>();
  const [tradeOpen, setTradeOpen] = useState(false);
  const [coverageDay, setCoverageDay] = useState<number | null>(null);
  const [coverageShift, setCoverageShift] = useState<ShiftType | null>(null);
  const [coverageStaffed, setCoverageStaffed] = useState(0);
  const [coverageRequired, setCoverageRequired] = useState(0);
  const [coverageLocation, setCoverageLocation] = useState("");
  const [coverageOpen, setCoverageOpen] = useState(false);
  const [filters, setFilters] = useState<ScheduleFilterState>(defaultFilters);
  const [filterShiftFill, setFilterShiftFill] = useState<"all" | "open">("all");

  // Build trade block lookup: day-shift keys that are on the trading block
  const tradeBlockKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const item of tradingBlock) {
      for (const s of item.shifts) {
        keys.add(`${s.day}-${s.shift}`);
      }
    }
    return keys;
  }, []);

  // Build premium lookup: trade block items with $ or incentive mentions
  const premiumKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const item of tradingBlock) {
      if (/\$|zelle|venmo|cash|bonus|premium|incentive/i.test(item.note)) {
        for (const s of item.shifts) {
          keys.add(`${s.day}-${s.shift}`);
        }
      }
    }
    return keys;
  }, []);

  const monthInfo = MONTHS[selectedMonth];
  const daysInMonth = monthInfo.days;

  const prevMonth = () => setSelectedMonth((m) => Math.max(0, m - 1));
  const nextMonth = () => setSelectedMonth((m) => Math.min(11, m + 1));

  // Build calendar grid with leading/trailing empty cells
  const firstDow = getDayOfWeek(1); // day-of-week for day 1
  const totalCells = Math.ceil((firstDow + daysInMonth) / 7) * 7;

  const calendarCells = useMemo(() => {
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDow; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length < totalCells) cells.push(null);
    return cells;
  }, [firstDow, daysInMonth, totalCells]);

  const weeks = useMemo(() => {
    const w: (number | null)[][] = [];
    for (let i = 0; i < calendarCells.length; i += 7) {
      w.push(calendarCells.slice(i, i + 7));
    }
    return w;
  }, [calendarCells]);

  // Get all assignments for a day, with open shift filtering
  const getRequired = (shift: ShiftType) => (shift === "Mid" ? 2 : shift === "On-Call" ? 1 : 3);

  const getDayAssignments = (day: number) => {
    const all: { shift: ShiftType; assignment: ShiftAssignment }[] = [];
    const shiftsToShow = filters.shiftTypes.length > 0 ? filters.shiftTypes : shiftTypes;
    const query = filters.searchQuery?.toLowerCase().trim() || "";

    for (const shift of shiftsToShow) {
      const key = `${day}-${shift}`;

      // Trade block filter
      if (filters.tradeBlockOnly && !tradeBlockKeys.has(key)) continue;
      // Premium filter
      if (filters.premiumOnly && !premiumKeys.has(key)) continue;

      // Search: match shift name
      if (query && !shift.toLowerCase().includes(query)) {
        // Still check if any provider name matches below
      }

      const assignments = schedule[key] || [];

      // Open shifts filter: only include shifts that are understaffed
      if (filterShiftFill === "open") {
        const required = getRequired(shift);
        if (assignments.length >= required) continue;
      }

      for (const a of assignments) {
        // Role filter
        if (filters.roles.length > 0 && !filters.roles.includes(a.role)) continue;
        // Search filter: match provider name, role, or shift
        if (query) {
          const nameMatch = a.staffName.toLowerCase().includes(query);
          const roleMatch = a.role.toLowerCase().includes(query);
          const shiftMatch = shift.toLowerCase().includes(query);
          if (!nameMatch && !roleMatch && !shiftMatch) continue;
        }
        all.push({ shift, assignment: a });
      }

      // For open shifts mode, add a placeholder if no assignments exist for understaffed shift
      if (filterShiftFill === "open" && assignments.length === 0) {
        // We still want to show the day even if completely empty
      }
    }
    return all;
  };

  // Check if a day has any open shifts (for highlighting)
  const dayHasOpenShifts = (day: number) => {
    const shiftsToShow = filters.shiftTypes.length > 0 ? filters.shiftTypes : shiftTypes;
    for (const shift of shiftsToShow) {
      const key = `${day}-${shift}`;
      const assignments = schedule[key] || [];
      const required = getRequired(shift);
      if (assignments.length < required) return true;
    }
    return false;
  };

  const handleShiftClick = (day: number, shift: ShiftType, staffId: string, staffName: string, role: Role) => {
    // Open shift pickup — open the coverage dialog
    if (staffId === SELF_ID) {
      setCoverageDay(day);
      setCoverageShift(shift);
      const assignments = schedule[`${day}-${shift}`] || [];
      setCoverageStaffed(assignments.length);
      setCoverageRequired(getRequired(shift));
      setCoverageLocation(assignments[0]?.location || "Main Clinic");
      setCoverageOpen(true);
      return;
    }
    setTradeTarget({ day, shift, staffId, staffName, role });
    setTradeOpen(true);
  };

  // Mobile: Skylight-style view
  if (isMobile) {
    return (
      <>
        <ProviderActionItems />
        <MobileScheduleView
          selectedMonth={selectedMonth}
          onMonthChange={setSelectedMonth}
          schedule={schedule}
          selfId={SELF_ID}
          tradeBlockKeys={tradeBlockKeys}
          premiumKeys={premiumKeys}
          onShiftClick={handleShiftClick}
          showMode={showMode}
        />
        <TradeProposalDialog
          open={tradeOpen}
          onOpenChange={setTradeOpen}
          targetShift={tradeTarget}
          schedule={schedule}
        />
        <CoverageRequestDialog
          open={coverageOpen}
          onOpenChange={setCoverageOpen}
          day={coverageDay}
          month={monthInfo.short}
          shift={coverageShift}
          currentStaffed={coverageStaffed}
          required={coverageRequired}
          location={coverageLocation}
          schedule={schedule}
          selfId={SELF_ID}
        />
      </>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      {/* Action Items — what needs your attention */}
      <ProviderActionItems />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">My Schedule</h1>
          <div className="flex items-center gap-1 border border-border rounded-lg">
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={prevMonth} disabled={selectedMonth === 0}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm font-semibold px-3 min-w-[10rem] text-center">
              {monthInfo.label} {CURRENT_YEAR} ({monthInfo.short} 1 – {monthInfo.short} {daysInMonth})
            </span>
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={nextMonth} disabled={selectedMonth === 11}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Show mode toggle + shift fill filter */}
        <div className="flex items-center gap-2">
          <ScheduleExportButton monthLabel={monthInfo.label} year={CURRENT_YEAR} printTargetId="provider-schedule-grid" schedule={schedule} daysInMonth={daysInMonth} />
          <div className="flex rounded-lg border border-border p-0.5">
            <Button variant={filterShiftFill === "all" ? "default" : "ghost"} size="sm" className="text-xs h-8" onClick={() => setFilterShiftFill("all")}>All Shifts</Button>
            <Button variant={filterShiftFill === "open" ? "default" : "ghost"} size="sm" className="text-xs h-8 gap-1.5" onClick={() => setFilterShiftFill("open")}>
              <AlertCircle className="w-3.5 h-3.5" />Open Shifts
            </Button>
          </div>
          <div className="flex rounded-lg border border-border p-0.5">
            <Button
              variant={showMode === "my-schedule" ? "default" : "ghost"}
              size="sm"
              className="text-xs h-8 gap-1.5"
              onClick={() => setShowMode("my-schedule")}
            >
              <User className="w-3.5 h-3.5" />
              My Schedule
            </Button>
            <Button
              variant={showMode === "full-schedule" ? "default" : "ghost"}
              size="sm"
              className="text-xs h-8 gap-1.5"
              onClick={() => setShowMode("full-schedule")}
            >
              <Eye className="w-3.5 h-3.5" />
              Full Schedule
            </Button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <ScheduleFilters filters={filters} onChange={setFilters} />
        {showMode === "full-schedule" && !hasActiveFilters(filters) && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground ml-auto">
            <Repeat2 className="w-3.5 h-3.5 text-secondary shrink-0" />
            <span>Click any teammate's name to propose a trade</span>
          </div>
        )}
      </div>

      {/* Calendar Grid — Apple Calendar style */}
      <div className="border border-border rounded-xl overflow-hidden bg-card" id="provider-schedule-grid">
        {/* Day headers */}
        <div className="grid grid-cols-7 border-b border-border">
          {dayNames.map((d) => (
            <div
              key={d}
              className={cn(
                "text-center text-[11px] font-semibold uppercase tracking-wider py-2",
                (d === "Sun" || d === "Sat") ? "text-red-400" : "text-muted-foreground"
              )}
            >
              {d}
            </div>
          ))}
        </div>

        {/* Weeks */}
        {weeks.map((week, wi) => (
          <div key={wi} className="grid grid-cols-7 border-b border-border/60 last:border-b-0">
            {week.map((day, di) => {
              if (day === null) {
                return <div key={di} className="min-h-[7rem] border-r border-border/40 last:border-r-0 bg-muted/10" />;
              }

              const isToday = day === 6 && selectedMonth === CURRENT_MONTH;
              const weekend = isWeekend(day);
              const dayAssignments = getDayAssignments(day);
              const myAssignments = dayAssignments.filter((a) => a.assignment.staffId === SELF_ID);
              const hasMyShift = myAssignments.length > 0;
              const hasOpenShifts = dayHasOpenShifts(day);

              const visibleAssignments = showMode === "my-schedule"
                ? myAssignments
                : dayAssignments;

              return (
                <div
                  key={di}
                  className={cn(
                    "min-h-[7rem] border-r border-border/40 last:border-r-0 p-1.5 transition-colors relative",
                    weekend && "bg-muted/[0.06]",
                    hasMyShift && "bg-secondary/[0.04]",
                  )}
                >
                  {/* Day number — Apple style: circle for today */}
                  <div className="flex items-start justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "text-xs leading-none inline-flex items-center justify-center",
                          isToday
                            ? "w-6 h-6 rounded-full bg-secondary text-secondary-foreground font-bold"
                            : weekend
                              ? "text-red-400 font-medium"
                              : "text-muted-foreground font-medium"
                        )}
                      >
                        {day}
                      </span>
                      {/* Red line for open shifts */}
                      {hasOpenShifts && (
                        <div className="w-4 h-[2.5px] rounded-full bg-red-500" />
                      )}
                    </div>
                  </div>

                  {/* Assignments */}
                  <DayCellAssignments
                    visibleAssignments={visibleAssignments}
                    day={day}
                    showMode={showMode}
                    schedule={schedule}
                    tradeBlockKeys={tradeBlockKeys}
                    premiumKeys={premiumKeys}
                    onShiftClick={handleShiftClick}
                    dayAssignments={dayAssignments}
                  />

                  {/* Open shifts — clean red entries */}
                  {(() => {
                    const openShifts: { shift: ShiftType; staffed: number; required: number; location: string }[] = [];
                    for (const shift of shiftTypes) {
                      const key = `${day}-${shift}`;
                      const assignments = schedule[key] || [];
                      const assigned = assignments.length;
                      const req = getRequired(shift);
                      if (assigned < req) {
                        const loc = assignments[0]?.location || "Main Clinic";
                        openShifts.push({ shift, staffed: assigned, required: req, location: loc });
                      }
                    }
                    if (openShifts.length === 0) return null;
                    return (
                      <div className="mt-0.5 space-y-px">
                        {openShifts.map(({ shift, staffed, required, location }) => (
                          <TooltipProvider key={`open-${shift}`} delayDuration={150}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCoverageDay(day);
                                    setCoverageShift(shift);
                                    setCoverageStaffed(staffed);
                                    setCoverageRequired(required);
                                    setCoverageLocation(location);
                                    setCoverageOpen(true);
                                  }}
                                  className="w-full text-[10px] leading-tight font-semibold px-1.5 py-[3px] rounded-md border border-red-500/20 bg-red-500/[0.06] text-red-600 hover:bg-red-500/15 transition-colors cursor-pointer text-left truncate"
                                >
                                  {shift} · {shiftLabel(shift)} — needs {required - staffed}
                                </button>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="text-xs max-w-[220px]">
                                <p className="font-semibold text-red-600">Open Shift — Needs Coverage</p>
                                <p>{shift} · {shiftLabel(shift)}</p>
                                <p className="text-muted-foreground">{location}</p>
                                <p className="text-muted-foreground">{staffed}/{required} filled — need {required - staffed} more</p>
                                <p className="text-[10px] mt-1 text-secondary font-medium">Click to pick up this shift</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Legend — clean, Apple-style */}
      <div className="flex flex-wrap items-center gap-5 text-[11px] text-muted-foreground px-1">
        <div className="flex items-center gap-1.5">
          <div className="w-[5px] h-[5px] rounded-full bg-secondary" />
          <span>Your shifts</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-[2.5px] rounded-full bg-red-500" />
          <span className="text-red-500 font-medium">Open — tap to pick up</span>
        </div>
        <div className="flex items-center gap-3 ml-auto">
          {(["MD", "PA", "NP", "MA", "Front Desk"] as const).map((role) => (
            <div key={role} className="flex items-center gap-1">
              <div className={cn("w-2.5 h-2.5 rounded-sm", roleColorMap[role])} />
              <span>{role}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Trade Dialog */}
      <TradeProposalDialog
        open={tradeOpen}
        onOpenChange={setTradeOpen}
        targetShift={tradeTarget}
        schedule={schedule}
      />

      {/* Coverage Request Dialog */}
      <CoverageRequestDialog
        open={coverageOpen}
        onOpenChange={setCoverageOpen}
        day={coverageDay}
        month={monthInfo.short}
        shift={coverageShift}
        currentStaffed={coverageStaffed}
        required={coverageRequired}
        location={coverageLocation}
        schedule={schedule}
        selfId={SELF_ID}
      />
    </motion.div>
  );
};

export default ProviderCalendarView;
