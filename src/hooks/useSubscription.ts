import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export type SubStatus = "loading" | "none" | "trialing" | "trial_expired" | "active" | "past_due" | "canceled" | "demo";

interface SubscriptionState {
  status: SubStatus;
  daysRemaining: number | null;
  showTrialWarning: boolean;
}

export const useSubscription = (): SubscriptionState => {
  const { user, isDemo, loading: authLoading } = useAuth();
  const [state, setState] = useState<SubscriptionState>({
    status: "loading",
    daysRemaining: null,
    showTrialWarning: false,
  });

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setState({ status: "none", daysRemaining: null, showTrialWarning: false });
      return;
    }
    if (isDemo) {
      setState({ status: "demo", daysRemaining: null, showTrialWarning: false });
      return;
    }

    const fetchProfile = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("subscription_status, trial_ends_at, is_demo")
        .eq("user_id", user.id)
        .single();

      if (!data) {
        setState({ status: "none", daysRemaining: null, showTrialWarning: false });
        return;
      }

      if (data.is_demo) {
        setState({ status: "demo", daysRemaining: null, showTrialWarning: false });
        return;
      }

      const subStatus = data.subscription_status as string;

      if (subStatus === "active") {
        setState({ status: "active", daysRemaining: null, showTrialWarning: false });
        return;
      }

      if (subStatus === "trialing" && data.trial_ends_at) {
        const endsAt = new Date(data.trial_ends_at).getTime();
        const now = Date.now();
        const daysLeft = Math.ceil((endsAt - now) / (1000 * 60 * 60 * 24));

        if (daysLeft <= 0) {
          setState({ status: "trial_expired", daysRemaining: 0, showTrialWarning: false });
        } else {
          setState({
            status: "trialing",
            daysRemaining: daysLeft,
            showTrialWarning: daysLeft <= 15,
          });
        }
        return;
      }

      // past_due, canceled, or none
      setState({
        status: (subStatus as SubStatus) || "none",
        daysRemaining: null,
        showTrialWarning: false,
      });
    };

    fetchProfile();
  }, [user, isDemo, authLoading]);

  return state;
};
