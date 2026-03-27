import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type OnboardingEvent =
  | "onboarding_started"
  | "onboarding_completed"
  | "first_staff_added"
  | "first_schedule_generated"
  | "first_schedule_published"
  | "team_invited"
  | "provider_onboarding_completed";

/**
 * Tracks key onboarding milestones for email sequence triggers.
 * Events are stored in user metadata and can be consumed by
 * Supabase Edge Functions, webhooks, or email providers.
 *
 * Usage:
 *   const { trackEvent } = useOnboardingEvents();
 *   trackEvent("onboarding_completed");
 */
export function useOnboardingEvents() {
  const { user } = useAuth();

  const trackEvent = useCallback(
    async (event: OnboardingEvent, metadata?: Record<string, unknown>) => {
      if (!user) return;

      const payload = {
        event,
        user_id: user.id,
        email: user.email,
        timestamp: new Date().toISOString(),
        ...metadata,
      };

      // Store in user metadata for edge function consumption
      try {
        const existing = user.user_metadata?.onboarding_events || [];
        const alreadyTracked = existing.some((e: { event: string }) => e.event === event);
        if (alreadyTracked) return; // Don't duplicate events

        await supabase.auth.updateUser({
          data: {
            onboarding_events: [...existing, payload],
          },
        });
      } catch (err) {
        // Non-blocking — don't break the user flow
        console.warn("Failed to track onboarding event:", event, err);
      }
    },
    [user]
  );

  return { trackEvent };
}
