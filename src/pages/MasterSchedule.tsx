import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Users, Filter, Sun, Moon, Sunset, Phone } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useViewRole } from "@/components/AppLayout";
import ProviderRequestsCard from "@/components/ProviderRequestsCard";
import {
  staffMembers, buildMockSchedule, shiftTypes, dayNames, daysInMonth,
  getDayOfWeek, isWeekend, roleColorMap, shiftColorMap,
  type ShiftType,
} from "@/lib/mockData";

const shiftIcons: Record<ShiftType, typeof Sun> = {
  Morning: Sun, Mid: Sunset, Evening: Moon, "On-Call": Phone,
};

const MasterSchedule = () => {
  const { role } = useViewRole();
  const isAdmin = role === "admin";

  const [schedule] = useState(() => buildMockSchedule());
  const [viewMode, setViewMode] = useState<"day" | "week">("week");
  const [currentDay, setCurrentDay] = useState(4); // Mar 4 = today
  const [currentWeek, setCurrentWeek] = useState(0);
  const [filterRole, setFilterRole] = useState<string>("all");

  const weekStart = currentWeek * 7 + 1;
  const weekEnd = Math.min(weekStart + 6, daysInMonth);
  const weekDays = viewMode === "week"
    ? Array.from({ length: weekEnd - weekStart + 1 }, (_, i) => weekStart + i)
    : [currentDay];

  const totalWeeks = Math.ceil(daysInMonth / 7);

  // Count total providers per day
  const getProviderCount = (day: number) => {
    const uniqueStaff = new Set<string>();
    for (const shift of shiftTypes) {
      const assignments = schedule[`${day}-${shift}`] || [];
      assignments.forEach((a) => uniqueStaff.add(a.staffId));
    }
    return uniqueStaff.size;
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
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
            <Button variant={viewMode === "day" ? "default" : "ghost"} size="sm" className="text-xs" onClick={() => setViewMode("day")}>
              Day
            </Button>
            <Button variant={viewMode === "week" ? "default" : "ghost"} size="sm" className="text-xs" onClick={() => setViewMode("week")}>
              Week
            </Button>
          </div>
          <div className="flex items-center gap-1 border border-border rounded-lg">
            <Button
              variant="ghost" size="icon" className="h-9 w-9"
              onClick={() => viewMode === "week" ? setCurrentWeek(Math.max(0, currentWeek - 1)) : setCurrentDay(Math.max(1, currentDay - 1))}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm font-medium px-2 min-w-[6rem] text-center">
              {viewMode === "week" ? `Mar ${weekStart}–${weekEnd}` : `Mar ${currentDay}`}
            </span>
            <Button
              variant="ghost" size="icon" className="h-9 w-9"
              onClick={() => viewMode === "week" ? setCurrentWeek(Math.min(totalWeeks - 1, currentWeek + 1)) : setCurrentDay(Math.min(daysInMonth, currentDay + 1))}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <Select value={filterRole} onValueChange={setFilterRole}>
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
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3 w-24 sticky left-0 bg-card z-10">
                    Shift
                  </th>
                  {weekDays.map((day) => {
                    const dow = getDayOfWeek(day);
                    const weekend = isWeekend(day);
                    const count = getProviderCount(day);
                    const isLight = count <= 2;
                    return (
                      <th key={day} className={cn("text-center p-3 min-w-[8rem]", weekend ? "text-destructive/70" : "text-muted-foreground")}>
                        <div className="text-xs font-medium">{dayNames[dow]}</div>
                        <div className="text-base font-bold mt-0.5">Mar {day}</div>
                        <Badge variant={isLight ? "destructive" : "outline"} className="text-[10px] mt-1">
                          {count} staff
                        </Badge>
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
                        const filtered = filterRole === "all" ? assignments : assignments.filter((a) => a.role === filterRole);
                        return (
                          <td key={day} className="p-2 align-top">
                            <div className="space-y-1 min-h-[2.5rem]">
                              {filtered.map((a, i) => (
                                <TooltipProvider key={i} delayDuration={200}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <div className={cn("text-[11px] font-medium px-1.5 py-0.5 rounded truncate", roleColorMap[a.role])}>
                                        {a.staffName}
                                      </div>
                                    </TooltipTrigger>
                                    <TooltipContent><p>{a.staffName} · {a.role}</p></TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              ))}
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

      <ProviderRequestsCard />

      {!isAdmin && (
        <p className="text-xs text-muted-foreground text-center">Read-only view. Contact admin for schedule changes.</p>
      )}
    </motion.div>
  );
};

export default MasterSchedule;
