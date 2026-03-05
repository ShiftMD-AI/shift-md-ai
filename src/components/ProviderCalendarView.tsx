import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  ChevronLeft, ChevronRight, Sun, Moon, Sunset, Phone, User, Repeat2, Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  staffMembers, buildMockSchedule, shiftTypes, dayNames,
  getDayOfWeek, isWeekend, roleColorMap, shiftColorMap,
  type ShiftType, type ShiftAssignment, type Role,
} from "@/lib/mockData";
import TradeProposalDialog from "@/components/TradeProposalDialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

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

const CURRENT_MONTH = 2; // March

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

const ProviderCalendarView = () => {
  const [selectedMonth, setSelectedMonth] = useState(CURRENT_MONTH);
  const [showMode, setShowMode] = useState<ShowMode>("full-schedule");
  const [schedule] = useState(() => buildMockSchedule());
  const [tradeTarget, setTradeTarget] = useState<TradeTarget | undefined>();
  const [tradeOpen, setTradeOpen] = useState(false);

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

  // Get all assignments for a day
  const getDayAssignments = (day: number) => {
    const all: { shift: ShiftType; assignment: ShiftAssignment }[] = [];
    for (const shift of shiftTypes) {
      const key = `${day}-${shift}`;
      const assignments = schedule[key] || [];
      for (const a of assignments) {
        all.push({ shift, assignment: a });
      }
    }
    return all;
  };

  const handleShiftClick = (day: number, shift: ShiftType, staffId: string, staffName: string, role: Role) => {
    if (staffId === SELF_ID) return;
    setTradeTarget({ day, shift, staffId, staffName, role });
    setTradeOpen(true);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Schedule</h1>
          <div className="flex items-center gap-1 border border-border rounded-lg">
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={prevMonth} disabled={selectedMonth === 0}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm font-semibold px-3 min-w-[10rem] text-center">
              {monthInfo.label} 2026 ({monthInfo.short} 1 – {monthInfo.short} {daysInMonth})
            </span>
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={nextMonth} disabled={selectedMonth === 11}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Show mode toggle */}
        <div className="flex items-center gap-2">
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

      {/* Trade hint */}
      {showMode === "full-schedule" && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 border border-border rounded-lg px-3 py-2">
          <Repeat2 className="w-3.5 h-3.5 text-secondary shrink-0" />
          <span>Click any teammate's name to propose a trade</span>
        </div>
      )}

      {/* Calendar Grid */}
      <div className="border border-border rounded-lg overflow-hidden bg-card">
        {/* Day headers */}
        <div className="grid grid-cols-7 border-b border-border bg-primary/5">
          {dayNames.map((d) => (
            <div
              key={d}
              className={cn(
                "text-center text-xs font-bold uppercase tracking-wider py-2.5",
                (d === "Sun" || d === "Sat") ? "text-destructive/70" : "text-foreground"
              )}
            >
              {d}
            </div>
          ))}
        </div>

        {/* Weeks */}
        {weeks.map((week, wi) => (
          <div key={wi} className="grid grid-cols-7 border-b border-border last:border-b-0">
            {week.map((day, di) => {
              if (day === null) {
                return <div key={di} className="min-h-[6rem] bg-muted/30 border-r border-border last:border-r-0" />;
              }

              const weekend = isWeekend(day);
              const dayAssignments = getDayAssignments(day);
              const myAssignments = dayAssignments.filter((a) => a.assignment.staffId === SELF_ID);
              const hasMyShift = myAssignments.length > 0;

              const visibleAssignments = showMode === "my-schedule"
                ? myAssignments
                : dayAssignments;

              return (
                <div
                  key={di}
                  className={cn(
                    "min-h-[6rem] border-r border-border last:border-r-0 p-1 transition-colors",
                    weekend && "bg-muted/20",
                    hasMyShift && showMode === "full-schedule" && "bg-primary/[0.03]",
                  )}
                >
                  {/* Day number */}
                  <div className="flex items-center justify-between mb-0.5">
                    <span
                      className={cn(
                        "text-xs font-bold leading-none",
                        weekend ? "text-destructive/70" : "text-foreground"
                      )}
                    >
                      {monthInfo.short} {day}
                    </span>
                  </div>

                  {/* Assignments */}
                  <div className="space-y-px">
                    {visibleAssignments.map(({ shift, assignment: a }, i) => {
                      const isSelf = a.staffId === SELF_ID;
                      const canTrade = !isSelf && showMode === "full-schedule";
                      const lastName = a.staffName.split(" ").pop() || a.staffName;

                      return (
                        <TooltipProvider key={`${shift}-${a.staffId}-${i}`} delayDuration={200}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div
                                onClick={() => canTrade && handleShiftClick(day, shift, a.staffId, a.staffName, a.role)}
                                className={cn(
                                  "text-[10px] leading-tight font-medium px-1 py-0.5 rounded truncate",
                                  isSelf
                                    ? "bg-primary/15 text-primary font-bold ring-1 ring-primary/25"
                                    : roleColorMap[a.role],
                                  canTrade && "cursor-pointer hover:ring-1 hover:ring-secondary/40 transition-all",
                                )}
                              >
                                {isSelf ? (
                                  <>{lastName} ({shiftLabel(shift)})</>
                                ) : showMode === "full-schedule" ? (
                                  <>{lastName} ({shiftLabel(shift)})</>
                                ) : (
                                  <>{shift} ({shiftLabel(shift)})</>
                                )}
                              </div>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="text-xs">
                              <p className="font-semibold">{a.staffName}</p>
                              <p className="text-muted-foreground">{a.role} · {shift} ({shiftLabel(shift)})</p>
                              {canTrade && <p className="text-[10px] text-muted-foreground mt-0.5">Click to propose trade</p>}
                              {isSelf && <p className="text-[10px] text-muted-foreground mt-0.5">This is you</p>}
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      );
                    })}
                    {showMode === "full-schedule" && dayAssignments.some(
                      (a) => !(schedule[`${day}-${a.shift}`] || []).length
                    ) && (
                      <div className="text-[9px] text-destructive/60 font-medium">**OPEN**</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground px-1">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-primary/15 ring-1 ring-primary/25" />
          <span>Your shifts</span>
        </div>
        <div className="flex items-center gap-3">
          {(["MD", "PA", "NP", "MA", "Front Desk"] as const).map((role) => (
            <div key={role} className="flex items-center gap-1">
              <div className={cn("w-3 h-3 rounded", roleColorMap[role])} />
              <span>{role}</span>
            </div>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-3">
          <span className="font-medium text-foreground/80">Shifts:</span>
          <span>8a-4p Morning</span>
          <span>12p-12a Mid</span>
          <span>4p-12a Evening</span>
          <span>10p-6a On-Call</span>
        </div>
      </div>

      {/* Trade Dialog */}
      <TradeProposalDialog
        open={tradeOpen}
        onOpenChange={setTradeOpen}
        targetShift={tradeTarget}
        schedule={schedule}
      />
    </motion.div>
  );
};

export default ProviderCalendarView;
