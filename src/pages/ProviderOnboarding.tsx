import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Stethoscope, ChevronRight, ChevronLeft, Check, Eye, EyeOff,
  CalendarX, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useOnboardingEvents } from "@/hooks/useOnboardingEvents";

const roleColorDot: Record<string, string> = {
  MD: "bg-role-md",
  PA: "bg-role-pa",
  NP: "bg-role-np",
  MA: "bg-role-ma",
  "Front Desk": "bg-role-frontdesk",
};

const STEPS = ["Account", "Done"];

interface InviteData {
  staff_id: string;
  name: string;
  email: string;
  role: string;
  clinic_name: string;
  organization_id: string;
}

const ProviderOnboarding = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { trackEvent } = useOnboardingEvents();
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get("token");

  const [step, setStep] = useState(-1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inviteData, setInviteData] = useState<InviteData | null>(null);
  const [completing, setCompleting] = useState(false);

  // Form state
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);

  // Validate invite token on mount
  useEffect(() => {
    if (!inviteToken) {
      setError("No invite token found. Please use the invite link from your admin.");
      setLoading(false);
      return;
    }

    const validate = async () => {
      try {
        const { data, error: fnError } = await supabase.functions.invoke("provider-invite", {
          body: { action: "validate", token: inviteToken },
        });
        if (fnError || data?.error) {
          setError(data?.error || fnError?.message || "Invalid invite link");
          return;
        }
        setInviteData(data);
      } catch (err: any) {
        setError(err?.message || "Failed to validate invite");
      } finally {
        setLoading(false);
      }
    };
    validate();
  }, [inviteToken]);

  const next = () => setStep((s) => Math.min(s + 1, 1));
  const prev = () => setStep((s) => Math.max(s - 1, -1));

  const canProceed = (() => {
    if (step === 0) return password.length >= 8;
    return true;
  })();

  const handleComplete = async () => {
    if (!inviteData) return;
    setCompleting(true);
    try {
      // 1. Create auth account
      const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
        email: inviteData.email,
        password,
        options: {
          data: { display_name: inviteData.name },
        },
      });
      if (signUpErr) throw signUpErr;

      // 2. Complete onboarding via edge function
      const { error: completeErr } = await supabase.functions.invoke("provider-invite", {
        body: {
          action: "complete",
          staff_id: inviteData.staff_id,
          preferences: {},
        },
      });

      if (completeErr) {
        console.error("Complete error:", completeErr);
        // Don't throw — account was created, link may have worked
      }

      trackEvent("provider_onboarding_completed", { clinic: inviteData.clinic_name });
      toast({ title: "Account created!", description: "Please check your email to verify your account." });
    } catch (err: any) {
      toast({ title: "Error", description: err?.message || "Something went wrong", variant: "destructive" });
      setCompleting(false);
      return;
    }
    setCompleting(false);
    next(); // Go to "Done" screen
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin text-secondary mx-auto" />
          <p className="text-muted-foreground">Validating your invite…</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !inviteData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-destructive/10 mx-auto flex items-center justify-center">
            <CalendarX className="w-8 h-8 text-destructive" />
          </div>
          <h1 className="text-xl font-bold">Invalid Invite</h1>
          <p className="text-muted-foreground">{error || "This invite link is invalid or has expired."}</p>
          <Button variant="outline" onClick={() => navigate("/login")}>Go to Login</Button>
        </div>
      </div>
    );
  }

  const PROVIDER_NAME = inviteData.name;
  const PROVIDER_EMAIL = inviteData.email;
  const PROVIDER_ROLE = inviteData.role;
  const CLINIC_NAME = inviteData.clinic_name;

  // ── Welcome Screen ──
  if (step === -1) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-secondary mx-auto flex items-center justify-center">
            <Stethoscope className="w-8 h-8 text-secondary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{CLINIC_NAME}</h1>
            <p className="text-muted-foreground mt-2">
              You've been invited to join <span className="font-semibold text-foreground">{CLINIC_NAME}</span> on ShiftMD.
              Set up your profile to get started.
            </p>
          </div>
          <Button size="lg" className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-2 text-base" onClick={next}>
            Get started <ChevronRight className="w-5 h-5" />
          </Button>
        </motion.div>
      </div>
    );
  }

  // ── Complete Screen ──
  if (step === 1) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-secondary/20 mx-auto flex items-center justify-center">
            <Check className="w-8 h-8 text-secondary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">You're all set, {PROVIDER_NAME.split(" ")[0]}!</h1>
            <p className="text-muted-foreground mt-2">Check your email to verify your account, then sign in.</p>
          </div>
          <Card>
            <CardContent className="p-4 text-left space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Role</span>
                <div className="flex items-center gap-2">
                  <span className={cn("w-2.5 h-2.5 rounded-full", roleColorDot[PROVIDER_ROLE] || "bg-muted")} />
                  <span className="text-sm font-semibold">{PROVIDER_ROLE}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Clinic</span>
                <span className="text-sm font-semibold">{CLINIC_NAME}</span>
              </div>
            </CardContent>
          </Card>
          <p className="text-xs text-muted-foreground">You can set shift preferences and blackout dates from your profile after signing in.</p>
          <Button size="lg" className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-2 text-base" onClick={() => navigate("/login")}>
            Sign in <ChevronRight className="w-5 h-5" />
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Progress header */}
      <div className="sticky top-0 z-10 bg-card border-b border-border p-4">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold">Step {step + 1} of 1</p>
            <p className="text-xs text-muted-foreground">{STEPS[step]}</p>
          </div>
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-secondary transition-all" style={{ width: `100%` }} />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4 md:p-8">
        <div className="max-w-lg mx-auto">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
              {step === 0 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold">Create your account</h2>
                    <p className="text-muted-foreground mt-1 text-sm">Verify your info and set a password.</p>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <Label>Name</Label>
                      <Input value={PROVIDER_NAME} disabled className="mt-1.5 bg-muted" />
                    </div>
                    <div>
                      <Label>Email</Label>
                      <Input value={PROVIDER_EMAIL} disabled className="mt-1.5 bg-muted" />
                    </div>
                    <div>
                      <Label>Role</Label>
                      <div className="flex items-center gap-2 mt-1.5 p-2.5 rounded-[var(--radius)] bg-muted border border-border">
                        <span className={cn("w-3 h-3 rounded-full", roleColorDot[PROVIDER_ROLE] || "bg-muted")} />
                        <span className="text-sm font-medium">{PROVIDER_ROLE}</span>
                        <Badge variant="outline" className="text-[10px] ml-auto">Assigned by admin</Badge>
                      </div>
                    </div>
                    <div>
                      <Label>Password *</Label>
                      <div className="relative mt-1.5">
                        <Input
                          type={showPw ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimum 8 characters"
                        />
                        <button
                          type="button"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                          onClick={() => setShowPw(!showPw)}
                        >
                          {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-border bg-card p-4">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <Button variant="ghost" onClick={prev} className="gap-1.5">
            <ChevronLeft className="w-4 h-4" /> Back
          </Button>
          <Button
            onClick={handleComplete}
            disabled={!canProceed || completing}
            className="bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-1.5"
          >
            {completing ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Create Account <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProviderOnboarding;
