import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Sparkles, Bell, Phone, Sun, Moon, Sunset, Filter, Download } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useViewRole } from "@/components/AppLayout";
import GenerateScheduleDialog from "@/components/GenerateScheduleDialog";
import ProviderRequestsCard from "@/components/ProviderRequestsCard";
import {
  staffMembers, buildMockSchedule, shiftTypes, dayShiftTypes, dayNames, daysInMonth,
  getDayOfWeek, isWeekend, generatePayPeriods, roleBadgeMap, roleColorMap, shiftColorMap,
  type ShiftType, type ShiftAssignment,
} from "@/lib/mockData";

const shiftIcons: Record<ShiftType, typeof Sun> = {
  Morning: Sun,
  Mid: Sunset,
  Evening: Moon,
  "On-Call": Phone,
};

const Schedule = () => {
  const { role } = useViewRole();
  const isAdmin = role === "admin";

  const [schedule, setSchedule] = useState(() => buildMockSchedule());
  const [showPayPeriods, setShowPayPeriods] = useState(true);
  const [filterRole, setFilterRole] = useState<string>("all");
  const [viewWeek, setViewWeek] = useState(0);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [scheduleKey, setScheduleKey] = useState(0);

  const handleGenerate = (_prompt: string, _isPublic: boolean) => {
    setSchedule(buildMockSchedule());
    setScheduleKey((k) => k + 1);
  };

  const payPeriods = useMemo(() => generatePayPeriods(daysInMonth), []);

  const getPayPeriodIndex = (day: number) => {
    const pp = payPeriods.find((p) => day >= p.startDay && day <= p.endDay);
    return pp?.index ?? 0;
  };

  // Week view: 7 days at a time
  const weekStart = viewWeek * 7 + 1;
  const weekEnd = Math.min(weekStart + 6, daysInMonth);
  const weekDays = Array.from({ length: weekEnd - weekStart + 1 }, (_, i) => weekStart + i);
  const totalWeeks = Math.ceil(daysInMonth / 7);

  const getRequired = (shift: ShiftType) => (shift === "Mid" ? 2 : shift === "On-Call" ? 1 : 3);

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            {isAdmin ? "Schedule" : "My Schedule"}
          </h1>
          <p className="text-muted-foreground mt-1">March 2026 — {isAdmin ? "Draft" : "View your assignments"}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 border border-border rounded-lg">
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setViewWeek(Math.max(0, viewWeek - 1))} disabled={viewWeek === 0}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm font-medium px-2 min-w-[6rem] text-center">
              Mar {weekStart}–{weekEnd}
            </span>
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setViewWeek(Math.min(totalWeeks - 1, viewWeek + 1))} disabled={viewWeek >= totalWeeks - 1}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          {isAdmin ? (
            <>
              <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-2" onClick={() => setGenerateOpen(true)}>
                <Sparkles className="w-4 h-4" />Regenerate
              </Button>
              <Button>Publish</Button>
              <GenerateScheduleDialog open={generateOpen} onOpenChange={setGenerateOpen} onGenerate={handleGenerate} mode="admin" />
            </>
          ) : (
            <>
              <Button variant="outline" className="gap-2" onClick={() => setSuggestOpen(true)}>
                <Sparkles className="w-4 h-4" />Suggest Changes
              </Button>
              <GenerateScheduleDialog open={suggestOpen} onOpenChange={setSuggestOpen} onGenerate={(_prompt, _isPublic) => {}} mode="provider" />
            </>
          )}
        </div>
      </div>

      {/* Controls Row */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={filterRole} onValueChange={setFilterRole}>
          <SelectTrigger className="w-36 h-9">
            <Filter className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="All Roles" />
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
        <div className="flex items-center gap-2">
          <Switch id="pp-toggle" checked={showPayPeriods} onCheckedChange={setShowPayPeriods} />
          <Label htmlFor="pp-toggle" className="text-xs text-muted-foreground cursor-pointer">Pay Periods</Label>
        </div>
        {/* Legend */}
        <div className="flex items-center gap-3 ml-auto text-xs">
          {shiftTypes.map((s) => {
            const Icon = shiftIcons[s];
            return (
              <div key={s} className="flex items-center gap-1">
                <Icon className="w-3 h-3" />
                <span className="text-muted-foreground">{s}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Schedule Grid */}
      <motion.div key={scheduleKey} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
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
                    return (
                      <th
                        key={day}
                        className={cn(
                          "text-center text-xs font-medium p-3 min-w-[7rem]",
                          weekend ? "text-destructive/70" : "text-muted-foreground"
                        )}
                      >
                        <div>{dayNames[dow]}</div>
                        <div className="text-base font-bold mt-0.5">{day}</div>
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
                          <div>
                            <p className="text-xs font-semibold">{shift}</p>
                            <p className="text-[10px] text-muted-foreground">
                              {shift === "Morning" ? "8A–4P" : shift === "Mid" ? "12P–12A" : shift === "Evening" ? "4P–12A" : "10P–6A"}
                            </p>
                          </div>
                        </div>
                      </td>
                      {weekDays.map((day) => {
                        const key = `${day}-${shift}`;
                        const assignments = schedule[key] || [];
                        const filtered = filterRole === "all" ? assignments : assignments.filter((a) => a.role === filterRole);
                        const required = getRequired(shift);
                        const isShort = assignments.length < required;
                        const ppIdx = getPayPeriodIndex(day);

                        return (
                          <td
                            key={day}
                            className={cn(
                              "p-2 align-top transition-colors",
                              showPayPeriods && ppIdx % 2 === 1 && "bg-payperiod-b",
                              isShort && shift !== "On-Call" && "border-l-2 border-destructive/30"
                            )}
                          >
                            <div className="space-y-1 min-h-[3rem]">
                              {filtered.map((a, i) => (
                                <TooltipProvider key={i} delayDuration={200}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <div className={cn(
                                        "text-[11px] font-medium px-1.5 py-0.5 rounded truncate cursor-default",
                                        roleColorMap[a.role]
                                      )}>
                                        {a.staffName.split(" ").slice(-1)[0]}
                                      </div>
                                    </TooltipTrigger>
                                    <TooltipContent side="top" className="text-xs">
                                      <p className="font-semibold">{a.staffName}</p>
                                      <p className="text-muted-foreground">{a.role} · {shift}</p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              ))}
                              {isShort && shift !== "On-Call" && (
                                <div className="text-[10px] text-destructive/70 italic">
                                  {required - assignments.length} needed
                                </div>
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
      </motion.div>

      {/* Provider Collaboration Requests */}
      <ProviderRequestsCard />

      {/* Pay Period Summary (Provider view) */}
      {!isAdmin && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Download className="w-4 h-4 text-muted-foreground" />
              Pay Period Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              {payPeriods.map((pp) => {
                // Count self's shifts in this period
                let dayShifts = 0;
                let callShifts = 0;
                for (let d = pp.startDay; d <= pp.endDay; d++) {
                  for (const s of dayShiftTypes) {
                    if ((schedule[`${d}-${s}`] || []).some((a) => a.staffId === "1")) dayShifts++;
                  }
                  if ((schedule[`${d}-On-Call`] || []).some((a) => a.staffId === "1")) callShifts++;
                }
                return (
                  <div key={pp.id} className={cn("p-4 rounded-lg border", pp.index % 2 === 0 ? "bg-card" : "bg-payperiod-b")}>
                    <p className="text-xs font-semibold text-muted-foreground">Mar {pp.startDay}–{pp.endDay}</p>
                    <div className="flex items-center gap-4 mt-2">
                      <div>
                        <p className="text-2xl font-bold">{dayShifts}</p>
                        <p className="text-[10px] text-muted-foreground">Day Shifts</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-shift-oncall">{callShifts}</p>
                        <p className="text-[10px] text-muted-foreground">On-Call</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <Button variant="outline" size="sm" className="mt-3 gap-1.5 text-xs">
              <Download className="w-3 h-3" /> Export CSV
            </Button>
          </CardContent>
        </Card>
      )}
    </motion.div>
  );
};

export default Schedule;
