import { useState } from "react";
import { X, Sparkles, Users, MapPin, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

type NudgeType = "staff" | "locations" | "ai_generations" | "ai_suggestions";

interface UsageLimitNudgeProps {
  type: NudgeType;
  used: number;
  limit: number;
  /** Show nudge when usage >= this percentage (0–1). Default 0.8 */
  threshold?: number;
}

const NUDGE_CONFIG: Record<NudgeType, {
  icon: typeof Sparkles;
  getMessage: (used: number, limit: number, remaining: number) => string;
}> = {
  staff: {
    icon: Users,
    getMessage: (used, limit, remaining) =>
      `${used} of ${limit} staff seats used — ${remaining} remaining. Need more room to grow?`,
  },
  locations: {
    icon: MapPin,
    getMessage: (used, limit, remaining) =>
      `${used} of ${limit} location${limit !== 1 ? "s" : ""} used — ${remaining} remaining.`,
  },
  ai_generations: {
    icon: Sparkles,
    getMessage: (used, limit, remaining) =>
      `${used} of ${limit} AI schedule generations used this month — ${remaining} left.`,
  },
  ai_suggestions: {
    icon: Sparkles,
    getMessage: (used, limit, remaining) =>
      `${used} of ${limit} AI availability suggestions used this month — ${remaining} left.`,
  },
};

export default function UsageLimitNudge({ type, used, limit, threshold = 0.8 }: UsageLimitNudgeProps) {
  const [dismissed, setDismissed] = useState(false);
  const navigate = useNavigate();
  const config = NUDGE_CONFIG[type];
  const Icon = config.icon;

  const ratio = limit > 0 ? used / limit : 0;
  const remaining = Math.max(0, limit - used);
  const isAtLimit = remaining === 0;

  // Don't show if dismissed, below threshold, or limit is unlimited
  if (dismissed || ratio < threshold || limit >= 999) return null;

  return (
    <div className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg border text-sm ${
      isAtLimit
        ? "bg-destructive/5 border-destructive/20 text-destructive"
        : "bg-amber-50 border-amber-200/50 text-amber-900 dark:bg-amber-950/30 dark:border-amber-800/30 dark:text-amber-200"
    }`}>
      <div className="flex items-center gap-2 min-w-0">
        <Icon className="w-4 h-4 shrink-0" />
        <span className="text-xs sm:text-sm truncate">
          {config.getMessage(used, limit, remaining)}
        </span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs gap-1"
          onClick={() => navigate("/profile?tab=upgrade")}
        >
          Upgrade <ArrowUpRight className="w-3 h-3" />
        </Button>
        <button
          onClick={() => setDismissed(true)}
          className="text-muted-foreground hover:text-foreground transition-colors p-0.5"
          aria-label="Dismiss"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
