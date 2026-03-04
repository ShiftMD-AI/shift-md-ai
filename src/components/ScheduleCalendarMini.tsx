import { Badge } from "@/components/ui/badge";

const days = Array.from({ length: 31 }, (_, i) => i + 1);
const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Mock coverage data
const coverage: Record<number, "full" | "partial" | "gap"> = {
  1: "full", 2: "full", 3: "full", 4: "partial", 5: "full",
  6: "full", 7: "full", 8: "full", 9: "full", 10: "full",
  11: "gap", 12: "full", 13: "full", 14: "full", 15: "partial",
  16: "full", 17: "full", 18: "full", 19: "full", 20: "full",
  21: "full", 22: "gap", 23: "full", 24: "full", 25: "full",
  26: "full", 27: "full", 28: "partial", 29: "full", 30: "full",
  31: "gap",
};

const staffAssignments: Record<number, string[]> = {
  1: ["Dr. Chen", "PA Torres", "MA Park"],
  2: ["Dr. Adams", "PA White", "MA Kim"],
  3: ["Dr. Chen", "PA Torres", "MA Park"],
  11: ["Dr. Adams"],
  22: ["PA Torres"],
  31: ["MA Park"],
};

const statusColor = {
  full: "bg-status-covered/15 border-status-covered/30",
  partial: "bg-status-partial/10 border-status-partial/30",
  gap: "bg-status-gap/10 border-status-gap/30",
};

const statusDot = {
  full: "bg-status-covered",
  partial: "bg-status-partial",
  gap: "bg-status-gap",
};

const ScheduleCalendarMini = () => {
  // March 2026 starts on Sunday (0)
  const startDay = 0;
  const blanks = Array.from({ length: startDay }, (_, i) => i);

  return (
    <div>
      <div className="grid grid-cols-7 gap-1 mb-2">
        {dayNames.map((d) => (
          <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {blanks.map((b) => (
          <div key={`blank-${b}`} />
        ))}
        {days.map((day) => {
          const status = coverage[day] || "full";
          const staff = staffAssignments[day];
          return (
            <div
              key={day}
              className={`rounded-lg border p-1.5 min-h-[3.5rem] md:min-h-[4.5rem] transition-colors cursor-pointer hover:ring-1 hover:ring-ring/20 ${statusColor[status]}`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold">{day}</span>
                <div className={`w-1.5 h-1.5 rounded-full ${statusDot[status]}`} />
              </div>
              {staff && (
                <div className="space-y-0.5 hidden md:block">
                  {staff.slice(0, 2).map((s) => (
                    <p key={s} className="text-[10px] text-muted-foreground truncate">{s}</p>
                  ))}
                  {staff.length > 2 && (
                    <p className="text-[10px] text-muted-foreground">+{staff.length - 2} more</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-status-covered" />
          Fully covered
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-status-partial" />
          Partial coverage
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-status-gap" />
          Coverage gap
        </div>
      </div>
    </div>
  );
};

export default ScheduleCalendarMini;
