import { useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Users, Filter, Sun, Moon, Sunset, Phone, Repeat2, User } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import MobileScheduleView from "@/components/MobileScheduleView";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useViewRole } from "@/components/AppLayout";
import ProviderRequestsCard from "@/components/ProviderRequestsCard";
import TradeProposalDialog from "@/components/TradeProposalDialog";
import TradingBlockCard from "@/components/TradingBlockCard";
import {
  staffMembers, buildMockSchedule, shiftTypes, dayNames, daysInMonth,
  getDayOfWeek, isWeekend, roleColorMap, shiftColorMap,
  defaultTeamRules,
  type ShiftType, type Role,
} from "@/lib/mockData";

const SELF_ID = "1";

const shiftIcons: Record<ShiftType, typeof Sun> = {
  Morning: Sun, Mid: Sunset, Evening: Moon, "On-Call": Phone,
};

interface TradeTarget {
  day: number;
  shift: ShiftType;
  staffId: string;
  staffName: string;
  role: Role;
}

const MasterSchedule = () => {
  const { role } = useViewRole();
  const isAdmin = role === "admin";

  const isMobile = useIsMobile();

  const [schedule] = useState(() => buildMockSchedule());
  const [selectedMonth, setSelectedMonth] = useState(2); // March
  const [viewMode, setViewMode] = useState<"day" | "week">("week");
  const [currentDay, setCurrentDay] = useState(4);
  const [currentWeek, setCurrentWeek] = useState(0);
  const [filterRole, setFilterRole] = useState<string>("all");
  const [justMe, setJustMe] = useState(false);
  const [tradeTarget, setTradeTarget] = useState<TradeTarget | undefined>();
  const [tradeOpen, setTradeOpen] = useState(false);

  const activeRules = defaultTeamRules.filter((r) => r.active);

  // Compute rule badges per cell: returns badges for a given (day, staffId)
  const getRuleBadges = (day: number, staffId: string) => {
    const badges: { label: string; color: string }[] = [];

    for (const rule of activeRules) {
      if (!rule.appliesToSchedule || !rule.badgeLabel) continue;

      const colorMap: Record<string, string> = {
        amber: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
        sky: "bg-sky-500/15 text-sky-700 dark:text-sky-400",
        rose: "bg-rose-500/15 text-rose-700 dark:text-rose-400",
        emerald: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
        violet: "bg-violet-500/15 text-violet-700 dark:text-violet-400",
      };

      // "First Out — Pre-Call Day": provider has on-call tomorrow
      if (rule.id === "tr-1" && day < daysInMonth) {
        const tomorrowOnCall = schedule[`${day + 1}-On-Call`] || [];
        if (tomorrowOnCall.some((a) => a.staffId === staffId)) {
          badges.push({ label: rule.badgeLabel, color: colorMap[rule.badgeColor || "amber"] });
        }
      }

      // "Senior Takes First Patient": if only 2 providers and this is the senior one
      if (rule.id === "tr-3") {
        const dayProviders = new Set<string>();
        for (const shift of shiftTypes) {
          (schedule[`${day}-${shift}`] || []).forEach((a) => {
            if (["MD", "PA", "NP"].includes(a.role)) dayProviders.add(a.staffId);
          });
        }
        if (dayProviders.size <= 2 && dayProviders.has(staffId)) {
          const staff = staffMembers.find((s) => s.id === staffId);
          const allDayStaff = [...dayProviders].map((id) => staffMembers.find((s) => s.id === id)).filter(Boolean);
          const maxSeniority = Math.max(...allDayStaff.map((s) => s!.seniority));
          if (staff && staff.seniority === maxSeniority) {
            badges.push({ label: rule.badgeLabel, color: colorMap[rule.badgeColor || "sky"] });
          }
        }
      }

      // "Post-Call Day Off": provider had on-call yesterday  
      if (rule.id === "tr-4" && day > 1) {
        const yesterdayOnCall = schedule[`${day - 1}-On-Call`] || [];
        if (yesterdayOnCall.some((a) => a.staffId === staffId)) {
          badges.push({ label: rule.badgeLabel, color: colorMap[rule.badgeColor || "rose"] });
        }
      }
    }

    return badges;
  };

  const weekStart = currentWeek * 7 + 1;
  const weekEnd = Math.min(weekStart + 6, daysInMonth);
  const weekDays = viewMode === "week"
    ? Array.from({ length: weekEnd - weekStart + 1 }, (_, i) => weekStart + i)
    : [currentDay];
  const totalWeeks = Math.ceil(daysInMonth / 7);

  const getProviderCount = (day: number) => {
    const uniqueStaff = new Set<string>();
    for (const shift of shiftTypes) {
      (schedule[`${day}-${shift}`] || []).forEach((a) => uniqueStaff.add(a.staffId));
    }
    return uniqueStaff.size;
  };

  const handleShiftClick = (day: number, shift: ShiftType, staffId: string, staffName: string, staffRole: Role) => {
    if (isAdmin || staffId === SELF_ID) return;
    setTradeTarget({ day, shift, staffId, staffName, role: staffRole });
    setTradeOpen(true);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      {isMobile ? (
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
              <Users className="w-6 h-6 text-secondary" />
              Team Schedule
            </h1>
          </div>
          <MobileScheduleView
            selectedMonth={selectedMonth}
            onMonthChange={setSelectedMonth}
            schedule={schedule}
            selfId={SELF_ID}
            onShiftClick={(day, shift, staffId, staffName, role) =>
              handleShiftClick(day, shift, staffId, staffName, role)
            }
            showMode="full-schedule"
          />
          <TradingBlockCard schedule={schedule} />
          <ProviderRequestsCard />
          <TradeProposalDialog
            open={tradeOpen}
            onOpenChange={setTradeOpen}
            targetShift={tradeTarget}
            schedule={schedule}
          />
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
                <Users className="w-7 h-7 text-secondary" />
                Team Schedule
              </h1>
              <p className="text-muted-foreground mt-1">Who's working — March 2026</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex rounded-lg border border-border p-0.5">
                <Button variant={viewMode === "day" ? "default" : "ghost"} size="sm" className="text-xs" onClick={() => setViewMode("day")}>Day</Button>
                <Button variant={viewMode === "week" ? "default" : "ghost"} size="sm" className="text-xs" onClick={() => setViewMode("week")}>Week</Button>
              </div>
              <div className="flex items-center gap-1 border border-border rounded-lg">
                <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => viewMode === "week" ? setCurrentWeek(Math.max(0, currentWeek - 1)) : setCurrentDay(Math.max(1, currentDay - 1))}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="text-sm font-medium px-2 min-w-[6rem] text-center">
                  {viewMode === "week" ? `Mar ${weekStart}–${weekEnd}` : `Mar ${currentDay}`}
                </span>
                <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => viewMode === "week" ? setCurrentWeek(Math.min(totalWeeks - 1, currentWeek + 1)) : setCurrentDay(Math.min(daysInMonth, currentDay + 1))}>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
              <Select value={filterRole} onValueChange={(v) => { setFilterRole(v); if (v !== "all") setJustMe(false); }}>
                <SelectTrigger className="w-32 h-9">
                  <Filter className="w-3.5 h-3.5 mr-1" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="MD">MD</SelectItem>
                  <SelectItem value="PA">PA</SelectItem>
                  <SelectItem value="NP">NP</SelectItem>
                  <SelectItem value="MA">MA</SelectItem>
                  <SelectItem value="Front Desk">Front Desk</SelectItem>
                </SelectContent>
              </Select>
              {!isAdmin && (
                <Button
                  size="sm"
                  variant={justMe ? "default" : "outline"}
                  className="text-xs h-9 gap-1.5"
                  onClick={() => { setJustMe(!justMe); if (!justMe) setFilterRole("all"); }}
                >
                  <User className="w-3.5 h-3.5" />
                  Just Me
                </Button>
              )}
            </div>
          </div>

          {/* Hint for providers */}
          {!isAdmin && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 border border-border rounded-lg px-3 py-2">
              <Repeat2 className="w-3.5 h-3.5 text-secondary shrink-0" />
              <span>Click any teammate's shift to propose a trade</span>
            </div>
          )}

          <Card className="overflow-hidden">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3 w-24 sticky left-0 bg-card z-10">Shift</th>
                      {weekDays.map((day) => {
                        const dow = getDayOfWeek(day);
                        const weekend = isWeekend(day);
                        const count = getProviderCount(day);
                        const isLight = count <= 2;
                        return (
                          <th key={day} className={cn("text-center p-3 min-w-[8rem]", weekend ? "text-destructive/70" : "text-muted-foreground")}>
                            <div className="text-xs font-medium">{dayNames[dow]}</div>
                            <div className="text-base font-bold mt-0.5">Mar {day}</div>
                            <Badge variant={isLight ? "destructive" : "outline"} className="text-[10px] mt-1">{count} staff</Badge>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {shiftTypes.map((shift) => {
                      const Icon = shiftIcons[shift];
                      return (
                        <tr key={shift} className="border-b border-border/50 last:border-0">
                          <td className="p-3 sticky left-0 bg-card z-10">
                            <div className="flex items-center gap-2">
                              <div className={cn("w-7 h-7 rounded-md flex items-center justify-center", shiftColorMap[shift])}>
                                <Icon className="w-3.5 h-3.5" />
                              </div>
                              <span className="text-xs font-semibold">{shift}</span>
                            </div>
                          </td>
                          {weekDays.map((day) => {
                            const assignments = schedule[`${day}-${shift}`] || [];
                            const filtered = justMe
                              ? assignments.filter((a) => a.staffId === SELF_ID)
                              : filterRole === "all" ? assignments : assignments.filter((a) => a.role === filterRole);
                            return (
                              <td key={day} className="p-2 align-top">
                                <div className="space-y-1 min-h-[2.5rem]">
                                  {filtered.map((a, i) => {
                                    const isSelf = a.staffId === SELF_ID;
                                    const canTrade = !isAdmin && !isSelf;
                                    const badges = getRuleBadges(day, a.staffId);
                                    return (
                                      <TooltipProvider key={i} delayDuration={200}>
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <div
                                              onClick={() => canTrade && handleShiftClick(day, shift, a.staffId, a.staffName, a.role)}
                                              className={cn(
                                                "text-[11px] font-medium px-1.5 py-0.5 rounded truncate",
                                                roleColorMap[a.role],
                                                isSelf && "ring-1 ring-primary/30",
                                                canTrade
                                                  ? "cursor-pointer hover:ring-2 hover:ring-secondary/40 hover:shadow-sm transition-all"
                                                  : "cursor-default"
                                              )}
                                            >
                                              <span className="flex items-center gap-1 flex-wrap">
                                                {a.staffName}
                                                {badges.map((b, bi) => (
                                                  <span key={bi} className={cn("text-[9px] font-bold px-1 py-px rounded-sm whitespace-nowrap", b.color)}>
                                                    {b.label}
                                                  </span>
                                                ))}
                                              </span>
                                            </div>
                                          </TooltipTrigger>
                                          <TooltipContent>
                                            <p>{a.staffName} · {a.role}</p>
                                            {badges.length > 0 && (
                                              <div className="mt-1 space-y-0.5">
                                                {badges.map((b, bi) => (
                                                  <p key={bi} className="text-[10px] text-muted-foreground">📋 {b.label}</p>
                                                ))}
                                              </div>
                                            )}
                                            {canTrade && <p className="text-[10px] text-muted-foreground mt-0.5">Click to propose trade</p>}
                                            {isSelf && <p className="text-[10px] text-muted-foreground mt-0.5">This is you</p>}
                                          </TooltipContent>
                                        </Tooltip>
                                      </TooltipProvider>
                                    );
                                  })}
                                  {filtered.length === 0 && (
                                    <div className="text-[10px] text-muted-foreground/50 italic">—</div>
                                  )}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <TradingBlockCard schedule={schedule} />

          <ProviderRequestsCard />

          {/* Trade Dialog */}
          <TradeProposalDialog
            open={tradeOpen}
            onOpenChange={setTradeOpen}
            targetShift={tradeTarget}
            schedule={schedule}
          />
        </>
      )}
    </motion.div>
  );
};

export default MasterSchedule;
