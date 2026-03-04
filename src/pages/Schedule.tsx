import { motion } from "framer-motion";
import { Sparkles, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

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

// Generate mock data
days.forEach((day) => {
  shifts.forEach((shift) => {
    const key = `${day}-${shift}`;
    const count = shift === "Mid" ? 2 : 3;
    const start = (day + shifts.indexOf(shift)) % staffPool.length;
    mockSchedule[key] = Array.from({ length: count }, (_, i) => staffPool[(start + i) % staffPool.length]);
  });
});

const roleColor: Record<string, string> = {
  MD: "text-role-md bg-role-md/10",
  PA: "text-role-pa bg-role-pa/10",
  MA: "text-role-ma bg-role-ma/10",
  "Front Desk": "text-role-frontdesk bg-role-frontdesk/10",
};

const Schedule = () => {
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
      </div>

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
                  return (
                    <div key={i} className="p-2 border-l border-border/30 min-h-[5rem] hover:bg-muted/30 transition-colors cursor-pointer">
                      <div className="text-[10px] text-muted-foreground mb-1">{day}</div>
                      <div className="space-y-1">
                        {assignments.map((a, j) => (
                          <div key={j} className={`text-[11px] font-medium px-1.5 py-0.5 rounded ${roleColor[a.role]}`}>
                            {a.name}
                          </div>
                        ))}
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
