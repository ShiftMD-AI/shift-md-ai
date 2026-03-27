import { useState } from "react";
import { X, CreditCard, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface TrialWarningBannerProps {
  daysRemaining: number;
}

const TrialWarningBanner = ({ daysRemaining }: TrialWarningBannerProps) => {
  const [dismissed, setDismissed] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  if (dismissed) return null;

  const handleAddCard = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("customer-portal");
      if (error) throw error;
      if (data?.url) {
        window.open(data.url, "_blank");
      } else {
        toast({
          title: "No active subscription",
          description: "Go to your profile to choose a plan first.",
        });
      }
    } catch {
      toast({
        title: "Unable to open billing",
        description: "Please try again or go to Profile → Billing.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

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
          onClick={handleAddCard}
          disabled={loading}
        >
          {loading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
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
