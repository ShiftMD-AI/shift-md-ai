import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { trackEvent } from "@/lib/analytics";

const STORAGE_KEY = "shiftmd_demo_email";
const DISMISS_KEY = "shiftmd_demo_email_dismissed";
const ACTIONS_KEY = "shiftmd_demo_actions";
const DISMISS_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes between prompts
const TIME_TRIGGER_MS = 3 * 60 * 1000; // Show after 3 minutes in demo

export type CaptureContext =
  | "schedule_generated"
  | "start_for_real"
  | "profile_billing"
  | "demo_reset"
  | "time_in_demo"
  | "availability_submitted";

interface DemoAction {
  action: string;
  timestamp: string;
}

interface UseDemoEmailCaptureReturn {
  /** Whether the capture modal should be shown */
  showCapture: boolean;
  /** The context that triggered the capture */
  captureContext: CaptureContext | null;
  /** Email already captured (if any) */
  capturedEmail: string | null;
  /** Call this to trigger a capture attempt at a specific touchpoint */
  triggerCapture: (context: CaptureContext) => void;
  /** Call when user submits their email */
  submitEmail: (email: string) => Promise<void>;
  /** Call when user dismisses the modal */
  dismiss: () => void;
  /** Track a demo action for personalization */
  trackDemoAction: (action: string) => void;
  /** Get all tracked demo actions */
  demoActions: DemoAction[];
}

export function useDemoEmailCapture(): UseDemoEmailCaptureReturn {
  const { isDemo } = useAuth();
  const [showCapture, setShowCapture] = useState(false);
  const [captureContext, setCaptureContext] = useState<CaptureContext | null>(null);
  const [capturedEmail, setCapturedEmail] = useState<string | null>(() => {
    try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
  });
  const [demoActions, setDemoActions] = useState<DemoAction[]>(() => {
    try {
      const stored = localStorage.getItem(ACTIONS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch { return []; }
  });
  const timeInDemoRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Time-based trigger: show after 3 minutes in demo if no email captured
  useEffect(() => {
    if (!isDemo || capturedEmail) return;

    timeInDemoRef.current = setTimeout(() => {
      triggerCapture("time_in_demo");
    }, TIME_TRIGGER_MS);

    return () => {
      if (timeInDemoRef.current) clearTimeout(timeInDemoRef.current);
    };
  }, [isDemo, capturedEmail]);

  const canShowCapture = useCallback((): boolean => {
    if (!isDemo) return false;
    if (capturedEmail) return false; // Already have their email

    // Check dismiss cooldown
    try {
      const lastDismissed = localStorage.getItem(DISMISS_KEY);
      if (lastDismissed) {
        const elapsed = Date.now() - parseInt(lastDismissed, 10);
        if (elapsed < DISMISS_COOLDOWN_MS) return false;
      }
    } catch {}

    return true;
  }, [isDemo, capturedEmail]);

  const triggerCapture = useCallback((context: CaptureContext) => {
    if (!canShowCapture()) return;
    setCaptureContext(context);
    setShowCapture(true);
  }, [canShowCapture]);

  const submitEmail = useCallback(async (email: string) => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;

    // Store locally
    localStorage.setItem(STORAGE_KEY, trimmed);
    setCapturedEmail(trimmed);
    setShowCapture(false);
    trackEvent("email_captured", { context: captureContext || "unknown" });

    // Store in Supabase for the edge function to pick up
    try {
      await supabase.functions.invoke("send-demo-emails", {
        body: {
          action: "capture",
          email: trimmed,
          context: captureContext,
          demo_actions: demoActions,
          captured_at: new Date().toISOString(),
        },
      });
    } catch (err) {
      console.warn("Failed to send email capture to backend:", err);
    }
  }, [captureContext, demoActions]);

  const dismiss = useCallback(() => {
    setShowCapture(false);
    setCaptureContext(null);
    try {
      localStorage.setItem(DISMISS_KEY, Date.now().toString());
    } catch {}
  }, []);

  const trackDemoAction = useCallback((action: string) => {
    const entry: DemoAction = { action, timestamp: new Date().toISOString() };
    setDemoActions((prev) => {
      const updated = [...prev, entry];
      try { localStorage.setItem(ACTIONS_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
  }, []);

  return {
    showCapture,
    captureContext,
    capturedEmail,
    triggerCapture,
    submitEmail,
    dismiss,
    trackDemoAction,
    demoActions,
  };
}
