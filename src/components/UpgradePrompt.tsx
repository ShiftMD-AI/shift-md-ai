import { ArrowUpRight, Crown, Sparkles, Users, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { openStripeCheckout, stripePaymentLinks } from "@/lib/stripePlans";
import { usePlanLimits } from "@/hooks/usePlanLimits";

type UpgradeType = "ai_generations" | "ai_suggestions" | "staff" | "locations";

interface UpgradePromptProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: UpgradeType;
}

const PLAN_ORDER = ["small", "growing", "mid", "large", "enterprise"];
const PLAN_NAMES: Record<string, string> = {
  small: "Small Clinic",
  growing: "Growing Clinic",
  mid: "Mid-Size",
  large: "Large Group",
  enterprise: "Enterprise",
};
const PLAN_PRICES: Record<string, string> = {
  small: "$98",
  growing: "$158",
  mid: "$238",
  large: "$338",
  enterprise: "$438",
};

const CONFIG: Record<UpgradeType, {
  icon: typeof Crown;
  title: string;
  getLimitText: (limits: ReturnType<typeof usePlanLimits>) => string;
  getUpgradeText: (nextTier: string) => string;
  addOnKey?: string;
  addOnLabel?: string;
  addOnPrice?: string;
}> = {
  ai_generations: {
    icon: Sparkles,
    title: "AI Generation Limit Reached",
    getLimitText: (l) =>
      `Your ${PLAN_NAMES[l.tier]} plan includes ${l.maxScheduleGenerations} AI schedule generations per month. Upgrade for more.`,
    getUpgradeText: (t) => `Upgrade to ${PLAN_NAMES[t]}`,
  },
  ai_suggestions: {
    icon: Sparkles,
    title: "AI Suggestion Limit Reached",
    getLimitText: (l) =>
      `Your ${PLAN_NAMES[l.tier]} plan includes ${l.maxAvailabilitySuggestions} AI availability suggestions per month. Upgrade for more.`,
    getUpgradeText: (t) => `Upgrade to ${PLAN_NAMES[t]}`,
  },
  staff: {
    icon: Users,
    title: "Staff Seat Limit Reached",
    getLimitText: (l) =>
      `Your ${PLAN_NAMES[l.tier]} plan supports ${l.planLicenses} staff members. You're using all ${l.usedLicenses}.`,
    getUpgradeText: (t) => `Upgrade to ${PLAN_NAMES[t]}`,
    addOnKey: "add_user",
    addOnLabel: "Add a Seat",
    addOnPrice: "$24/mo",
  },
  locations: {
    icon: MapPin,
    title: "Location Limit Reached",
    getLimitText: (l) =>
      `Your ${PLAN_NAMES[l.tier]} plan supports ${l.planLocations} location${l.planLocations !== 1 ? "s" : ""}. You're using all ${l.usedLocations}.`,
    getUpgradeText: (t) => `Upgrade to ${PLAN_NAMES[t]}`,
    addOnKey: "add_location",
    addOnLabel: "Add a Location",
    addOnPrice: "$198/mo",
  },
};

export default function UpgradePrompt({ open, onOpenChange, type }: UpgradePromptProps) {
  const planLimits = usePlanLimits();
  const config = CONFIG[type];
  const Icon = config.icon;

  const currentIndex = PLAN_ORDER.indexOf(planLimits.tier);
  const nextTier = currentIndex < PLAN_ORDER.length - 1 ? PLAN_ORDER[currentIndex + 1] : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon className="w-5 h-5 text-secondary" />
            {config.title}
          </DialogTitle>
          <DialogDescription>
            {config.getLimitText(planLimits)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {/* Upgrade to next tier */}
          {nextTier && (
            <button
              onClick={() => {
                onOpenChange(false);
                openStripeCheckout(nextTier);
              }}
              className="w-full flex items-center justify-between p-4 rounded-lg border-2 border-secondary/30 bg-secondary/5 hover:bg-secondary/10 transition-colors text-left"
            >
              <div>
                <p className="text-sm font-semibold flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 text-secondary" />
                  {config.getUpgradeText(nextTier)}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {PLAN_PRICES[nextTier]}/mo — more seats, more AI, more features
                </p>
              </div>
              <ArrowUpRight className="w-4 h-4 text-secondary shrink-0" />
            </button>
          )}

          {/* Add-on option */}
          {config.addOnKey && (
            <button
              onClick={() => {
                onOpenChange(false);
                const url = stripePaymentLinks[config.addOnKey!];
                if (url) window.open(url, "_blank");
              }}
              className="w-full flex items-center justify-between p-4 rounded-lg border border-border hover:bg-accent/50 transition-colors text-left"
            >
              <div>
                <p className="text-sm font-medium">{config.addOnLabel}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {config.addOnPrice} per additional — no plan change needed
                </p>
              </div>
              <ArrowUpRight className="w-4 h-4 text-muted-foreground shrink-0" />
            </button>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Maybe Later
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
