import { motion } from "framer-motion";
import { Sparkles, ChevronLeft, ChevronRight, DollarSign, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const shifts = ["Morning", "Mid", "Evening"];
const days = Array.from({ length: 31 }, (_, i) => i + 1);
const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type Assignment = { name: string; role: string };

const mockSchedule: Record<string, Assignment[]> = {};
const staffPool = [
  { name: "Dr. Chen", role: "MD" },
  { name: "Dr. Adams", role: "MD" },
  { name: "PA Torres", role: "PA" },
  { name: "PA White", role: "PA" },
  { name: "MA Park", role: "MA" },
  { name: "MA Kim", role: "MA" },
  { name: "R. Green", role: "Front Desk" },
  { name: "T. Harris", role: "Front Desk" },
];

// Generate mock data — leave some cells empty to represent open shifts
days.forEach((day) => {
  shifts.forEach((shift) => {
    const key = `${day}-${shift}`;
    const required = shift === "Mid" ? 2 : 3;
    const start = (day + shifts.indexOf(shift)) % staffPool.length;
    // Simulate gaps: some cells are understaffed
    const isGap = (day === 3 && shift === "Evening") || (day === 5 && shift === "Morning") || (day === 7 && shift === "Mid") || (day === 2 && shift === "Evening") || (day === 6 && shift === "Evening");
    const count = isGap ? Math.max(0, required - (day % 2 === 0 ? 2 : 1)) : required;
    mockSchedule[key] = Array.from({ length: count }, (_, i) => staffPool[(start + i) % staffPool.length]);
  });
});

const roleColor: Record<string, string> = {
  MD: "text-role-md bg-role-md/10",
  PA: "text-role-pa bg-role-pa/10",
  MA: "text-role-ma bg-role-ma/10",
  "Front Desk": "text-role-frontdesk bg-role-frontdesk/10",
};

// Active premiums — mirrors the defaults from Settings
const shiftPremiums: Record<string, number> = {
  Evening: 15,
  Weekend: 25,
  Holiday: 50,
};

const globalPremium = 0; // 0 means off

function getShiftPremium(shift: string, dayOfMonth: number): number {
  let premium = shiftPremiums[shift] || 0;
  // Days 1-7 map to Sun(0)..Sat(6); day 6,7 = Fri/Sat = weekend
  const dayOfWeek = (dayOfMonth) % 7; // simplified
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    premium = Math.max(premium, shiftPremiums["Weekend"] || 0);
  }
  premium += globalPremium;
  return premium;
}

function isOpenShift(key: string, shift: string): boolean {
  const assignments = mockSchedule[key] || [];
  const required = shift === "Mid" ? 2 : 3;
  return assignments.length < required;
}

const PremiumBadge = ({ premium }: { premium: number }) => (
  <TooltipProvider delayDuration={200}>
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold animate-pulse cursor-default">
          <DollarSign className="w-2.5 h-2.5" />
          +{premium}%
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" className="text-xs">
        <p className="font-semibold">Rate Premium Active</p>
        <p className="text-muted-foreground">+{premium}% above base hourly rate</p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

const Schedule = () => {
  // Count open shifts with premiums for the summary
  const openWithPremium: { day: number; shift: string; premium: number; needed: number }[] = [];
  days.slice(0, 7).forEach((day) => {
    shifts.forEach((shift) => {
      const key = `${day}-${shift}`;
      if (isOpenShift(key, shift)) {
        const premium = getShiftPremium(shift, day);
        const required = shift === "Mid" ? 2 : 3;
        const assigned = (mockSchedule[key] || []).length;
        if (premium > 0) {
          openWithPremium.push({ day, shift, premium, needed: required - assigned });
        }
      }
    });
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Schedule</h1>
          <p className="text-muted-foreground mt-1">March 2026 — Draft</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 border border-border rounded-lg">
            <Button variant="ghost" size="icon" className="h-9 w-9">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm font-medium px-2">March 2026</span>
            <Button variant="ghost" size="icon" className="h-9 w-9">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-2">
            <Sparkles className="w-4 h-4" />
            Regenerate
          </Button>
          <Button>Publish</Button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        {Object.entries(roleColor).map(([role, cls]) => (
          <div key={role} className="flex items-center gap-1.5">
            <div className={`w-3 h-3 rounded ${cls}`} />
            <span className="text-muted-foreground">{role}</span>
          </div>
        ))}
        <div className="h-4 w-px bg-border mx-1" />
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold">
            <DollarSign className="w-2.5 h-2.5" />%
          </span>
          <span className="text-muted-foreground">Premium Active</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded border-2 border-dashed border-destructive/50" />
          <span className="text-muted-foreground">Open / Needs Coverage</span>
        </div>
      </div>

      {/* Premium Summary Banner */}
      {openWithPremium.length > 0 && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-amber-500/30 bg-amber-500/5">
            <CardContent className="py-3 px-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-500/15 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">
                    {openWithPremium.length} open shift{openWithPremium.length !== 1 ? "s" : ""} with active premiums
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Premiums range from +{Math.min(...openWithPremium.map((s) => s.premium))}% to +{Math.max(...openWithPremium.map((s) => s.premium))}% above base rate
                  </p>
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  {openWithPremium.slice(0, 4).map((s, i) => (
                    <Badge key={i} variant="outline" className="text-[10px] border-amber-500/40 text-amber-600 dark:text-amber-400 whitespace-nowrap">
                      Mar {s.day} {s.shift} +{s.premium}%
                    </Badge>
                  ))}
                  {openWithPremium.length > 4 && (
                    <Badge variant="outline" className="text-[10px] border-amber-500/40 text-amber-600 dark:text-amber-400">
                      +{openWithPremium.length - 4} more
                    </Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Schedule Grid - Scrollable */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <div className="min-w-[1200px]">
            {/* Header row */}
            <div className="grid grid-cols-[80px_repeat(7,1fr)] border-b border-border">
              <div className="p-3 text-xs font-medium text-muted-foreground">Shift</div>
              {dayNames.map((d) => (
                <div key={d} className="p-3 text-xs font-medium text-muted-foreground text-center">{d}</div>
              ))}
            </div>

            {/* Week rows - show first week as sample */}
            {shifts.map((shift) => (
              <div key={shift} className="grid grid-cols-[80px_repeat(7,1fr)] border-b border-border/50 last:border-0">
                <div className="p-3 flex items-center">
                  <span className="text-xs font-semibold">{shift}</span>
                </div>
                {Array.from({ length: 7 }, (_, i) => {
                  const day = i + 1;
                  const key = `${day}-${shift}`;
                  const assignments = mockSchedule[key] || [];
                  const required = shift === "Mid" ? 2 : 3;
                  const open = assignments.length < required;
                  const premium = open ? getShiftPremium(shift, day) : 0;
                  const needed = required - assignments.length;

                  return (
                    <div
                      key={i}
                      className={cn(
                        "p-2 border-l border-border/30 min-h-[5rem] transition-colors cursor-pointer relative",
                        open && premium > 0
                          ? "bg-amber-500/5 hover:bg-amber-500/10 border-l-amber-500/30"
                          : open
                            ? "bg-destructive/5 hover:bg-destructive/10"
                            : "hover:bg-muted/30"
                      )}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] text-muted-foreground">{day}</span>
                        {open && premium > 0 && <PremiumBadge premium={premium} />}
                      </div>
                      <div className="space-y-1">
                        {assignments.map((a, j) => (
                          <div key={j} className={`text-[11px] font-medium px-1.5 py-0.5 rounded ${roleColor[a.role]}`}>
                            {a.name}
                          </div>
                        ))}
                        {open && (
                          <div className={cn(
                            "text-[10px] font-medium px-1.5 py-1 rounded border border-dashed text-center",
                            premium > 0
                              ? "border-amber-500/50 text-amber-600 dark:text-amber-400 bg-amber-500/10"
                              : "border-destructive/40 text-destructive/70"
                          )}>
                            {needed} open{premium > 0 && ` · +${premium}%`}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Warnings */}
      <Card className="border-status-gap/30 bg-status-gap/5">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-destructive">⚠ Schedule Warnings</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-1.5 text-sm">
            <li>• Mar 11 Evening — only 1 of 2 required staff assigned</li>
            <li>• Mar 22 Morning — no MD scheduled</li>
            <li>• PA Torres may exceed max hours (148/140)</li>
          </ul>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default Schedule;
