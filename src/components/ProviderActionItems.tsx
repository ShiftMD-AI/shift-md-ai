import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, ArrowLeftRight, Clock, ChevronRight, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { swapRequests, buildMockSchedule, shiftTypes, type ShiftType } from "@/lib/mockData";
import CalendarSyncCard from "@/components/CalendarSyncCard";
import { SELF_ID } from "@/lib/constants";

const DISMISS_KEY = "shiftmd_provider_todos_dismissed";

interface ActionItem {
  icon: typeof Clock;
  label: string;
  description: string;
  href: string;
  urgent: boolean;
}

const ProviderActionItems = () => {
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY) === "true");
  const schedule = buildMockSchedule();

  // Count pending swap requests for this user
  const pendingSwaps = swapRequests.filter(
    (s) =>
      (s.recipientId === SELF_ID && s.status === "proposed") ||
      (s.proposerId === SELF_ID && s.status === "countered")
  ).length;

  // Count upcoming shifts (next 7 days from day 1 of current month as proxy)
  const now = new Date();
  const currentDay = now.getDate();
  let upcomingShifts = 0;
  for (let day = currentDay; day <= Math.min(currentDay + 7, 31); day++) {
    for (const shift of shiftTypes) {
      const key = `${day}-${shift}`;
      const assignments = schedule[key] || [];
      if (assignments.some((a) => a.staffId === SELF_ID)) {
        upcomingShifts++;
      }
    }
  }

  const items: ActionItem[] = [];

  if (pendingSwaps > 0) {
    items.push({
      icon: ArrowLeftRight,
      label: `${pendingSwaps} shift trade${pendingSwaps !== 1 ? "s" : ""} need your response`,
      description: "Review and respond to trade requests",
      href: "/swaps",
      urgent: true,
    });
  }

  // Always show availability reminder for future months
  items.push({
    icon: CalendarCheck,
    label: "Submit your availability for next month",
    description: "Let us know when you can work",
    href: "/availability",
    urgent: false,
  });

  if (upcomingShifts > 0) {
    items.push({
      icon: Clock,
      label: `${upcomingShifts} shift${upcomingShifts !== 1 ? "s" : ""} in the next 7 days`,
      description: "View your upcoming schedule",
      href: "/dashboard",
      urgent: false,
    });
  }

  if (dismissed) {
    return <CalendarSyncCard compact />;
  }

  return (
    <div className="space-y-3">
    <CalendarSyncCard compact />
    <Card className="border-primary/10 bg-primary/[0.02]">
      <CardContent className="p-3 space-y-1.5">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">To Do</p>
          <button
            onClick={() => { localStorage.setItem(DISMISS_KEY, "true"); setDismissed(true); }}
            className="text-muted-foreground/50 hover:text-muted-foreground transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        {items.map((item, i) => {
          const Icon = item.icon;
          return (
            <Link
              key={i}
              to={item.href}
              className={cn(
                "flex items-center gap-3 p-2.5 rounded-lg transition-colors hover:bg-muted/50 group",
                item.urgent && "bg-destructive/5 hover:bg-destructive/10"
              )}
            >
              <div
                className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                  item.urgent ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"
                )}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.description}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors shrink-0" />
            </Link>
          );
        })}
      </CardContent>
    </Card>
    </div>
  );
};

export default ProviderActionItems;
