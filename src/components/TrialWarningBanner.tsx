import { useState } from "react";
import { X, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { stripePaymentLinks } from "@/lib/stripePlans";

interface TrialWarningBannerProps {
  daysRemaining: number;
}

const TrialWarningBanner = ({ daysRemaining }: TrialWarningBannerProps) => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-[hsl(38,92%,50%)] text-primary flex items-center justify-between px-4 py-2.5 text-sm font-medium">
      <div className="flex items-center gap-2">
        <CreditCard className="w-4 h-4 shrink-0" />
        <span>
          Your free trial ends in {daysRemaining} day{daysRemaining !== 1 ? "s" : ""}. Add a payment method to keep access.
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs bg-primary/10 border-primary/20 hover:bg-primary/20"
          onClick={() => {
            // Opens the "growing" plan link as a default — admin can pick tier on profile page
            window.open(stripePaymentLinks.growing, "_blank");
          }}
        >
          Add card →
        </Button>
        <button
          onClick={() => setDismissed(true)}
          className="text-primary/60 hover:text-primary transition-colors"
          aria-label="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default TrialWarningBanner;
