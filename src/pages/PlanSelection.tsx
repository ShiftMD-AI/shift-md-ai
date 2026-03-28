import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Stethoscope, Check, MessageSquare, CreditCard, AlertCircle, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { stripePaymentLinks, stripeAnnualPaymentLinks } from "@/lib/stripePlans";
import { trackEvent } from "@/lib/analytics";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface PlanCard {
  tier: "small" | "growing" | "mid" | "large" | "enterprise";
  name: string;
  subtitle: string;
  monthlyPrice: number;
  features: string[];
  highlight?: boolean;
}

const plans: PlanCard[] = [
  {
    tier: "small",
    name: "Small Clinic",
    subtitle: "1–5 providers",
    monthlyPrice: 49,
    features: [
      "AI schedule generation",
      "Mobile app for all staff",
      "On-call management",
      "Leave bank tracking",
      "Push notifications",
    ],
  },
  {
    tier: "growing",
    name: "Growing Clinic",
    subtitle: "6–10 providers",
    monthlyPrice: 79,
    features: [
      "Everything in Small",
      "Pay period reporting",
      "CSV payroll export",
      "Custom team rules (20)",
      "Rotation patterns",
    ],
    highlight: true,
  },
  {
    tier: "mid",
    name: "Mid-Size",
    subtitle: "11–20 providers",
    monthlyPrice: 119,
    features: [
      "Everything in Growing",
      "Master schedule view",
      "Role-based coverage map",
      "Priority support",
      "Dedicated onboarding call",
    ],
  },
  {
    tier: "large",
    name: "Large Group",
    subtitle: "21–40 providers",
    monthlyPrice: 169,
    features: [
      "Everything in Mid-Size",
      "Multi-location support",
      "Bulk availability entry",
      "Advanced analytics",
      "White-glove onboarding",
    ],
  },
  {
    tier: "enterprise",
    name: "Enterprise",
    subtitle: "41+ providers",
    monthlyPrice: 219,
    features: [
      "Everything included",
      "Unlimited locations",
      "API access",
      "Custom integrations",
      "Dedicated account manager",
    ],
  },
];

/** Annual = 10 months for the price of 12 (2 months free / ~17% savings) */
const getAnnualTotal = (monthly: number) => monthly * 10;
const getAnnualMonthly = (monthly: number) => Math.round(getAnnualTotal(monthly) / 12);

interface PlanSelectionProps {
  trialExpired?: boolean;
  pastDue?: boolean;
  canceled?: boolean;
}

const PlanSelection = ({ trialExpired = false, pastDue = false, canceled = false }: PlanSelectionProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [selecting, setSelecting] = useState<string | null>(null);
  const [isAnnual, setIsAnnual] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);

  const handleUpdatePayment = async () => {
    setPortalLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("customer-portal");
      if (error) throw error;
      if (data?.url) window.open(data.url, "_blank");
    } catch {
      toast({ title: "Unable to open billing portal", description: "Please try again.", variant: "destructive" });
    } finally {
      setPortalLoading(false);
    }
  };

  const handleSelectPlan = async (tier: PlanCard["tier"]) => {
    if (!user) return;
    setSelecting(tier);

    const now = new Date().toISOString();
    const trialEnd = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();

    const { error } = await supabase
      .from("profiles")
      .update({
        subscription_status: "trialing" as any,
        plan_tier: tier as any,
        trial_started_at: now,
        trial_ends_at: trialEnd,
      })
      .eq("user_id", user.id);

    if (error) {
      toast({ title: "Something went wrong", description: error.message, variant: "destructive" });
      setSelecting(null);
      return;
    }

    trackEvent("plan_selected", { tier, billing: isAnnual ? "annual" : "monthly" });
    toast({ title: "Welcome to ShiftMD!", description: "Your 90-day free trial has started." });
    navigate("/dashboard");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Minimal nav — logo only */}
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-14 flex items-center">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary">
              <Stethoscope className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight leading-none">ShiftMD</h1>
              <p className="text-[10px] text-muted-foreground leading-none mt-0.5">AI Scheduling</p>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10 max-w-2xl"
        >
          {trialExpired && (
            <div className="mb-6 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              Your free trial has ended. Select a plan to continue using ShiftMD.
            </div>
          )}

          {pastDue && (
            <div className="mb-6 rounded-lg border border-amber-300/50 bg-amber-50 dark:bg-amber-950/30 px-4 py-4 space-y-3">
              <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span className="text-sm font-semibold">Your payment didn't go through</span>
              </div>
              <p className="text-sm text-amber-800 dark:text-amber-300">
                Update your payment method to restore access to your account. Your schedule data and settings are safe.
              </p>
              <Button
                size="sm"
                className="gap-2"
                onClick={handleUpdatePayment}
                disabled={portalLoading}
              >
                {portalLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CreditCard className="w-3.5 h-3.5" />}
                Update Payment Method
              </Button>
            </div>
          )}

          {canceled && (
            <div className="mb-6 rounded-lg border border-muted bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
              Your subscription was canceled. Select a plan below to reactivate your account.
            </div>
          )}

          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
            {pastDue ? "Restore your account" : canceled ? "Welcome back" : "Choose your plan to get started"}
          </h2>
          {!pastDue && !canceled && (
            <p className="mt-3 text-muted-foreground text-sm md:text-base">
              Your first 90 days are free. No credit card required until day 91.
            </p>
          )}
          {canceled && (
            <p className="mt-3 text-muted-foreground text-sm md:text-base">
              Pick up right where you left off — your data is still here.
            </p>
          )}
        </motion.div>

        {/* Billing toggle */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="flex items-center gap-3 mb-2"
        >
          <Label htmlFor="billing-toggle" className={`text-sm font-medium cursor-pointer ${!isAnnual ? "text-foreground" : "text-muted-foreground"}`}>
            Monthly
          </Label>
          <Switch id="billing-toggle" checked={isAnnual} onCheckedChange={setIsAnnual} />
          <Label htmlFor="billing-toggle" className={`text-sm font-medium cursor-pointer ${isAnnual ? "text-foreground" : "text-muted-foreground"}`}>
            Annual
          </Label>
          {isAnnual && (
            <Badge variant="secondary" className="text-[10px] font-bold">
              Save ~17%
            </Badge>
          )}
        </motion.div>

        {/* Plan cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 w-full max-w-6xl">
          {plans.map((plan, i) => {
            const displayPrice = isAnnual ? getAnnualMonthly(plan.monthlyPrice) : plan.monthlyPrice;
            return (
            <motion.div
              key={plan.tier}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card
                className={
                  plan.highlight
                    ? "border-secondary shadow-md ring-1 ring-secondary/20 relative"
                    : "relative"
                }
              >
                {plan.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-secondary text-secondary-foreground text-[10px] font-bold uppercase tracking-wider">
                    Most Popular
                  </div>
                )}
                <CardHeader className="pb-3 pt-5">
                  <CardTitle className="text-sm font-bold">{plan.name}</CardTitle>
                  <p className="text-xs text-muted-foreground">{plan.subtitle}</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <span className="text-2xl font-bold tracking-tight">${displayPrice}</span>
                    <span className="text-xs text-muted-foreground">/mo</span>
                    {isAnnual && (
                      <span className="text-xs text-muted-foreground line-through ml-2">${plan.monthlyPrice}</span>
                    )}
                  </div>
                  {isAnnual && (
                    <p className="text-[10px] text-secondary font-medium -mt-2">
                      ${getAnnualTotal(plan.monthlyPrice)}/yr — 2 months free
                    </p>
                  )}

                  <ul className="space-y-2">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-xs text-muted-foreground">
                        <Check className="w-3.5 h-3.5 text-secondary mt-0.5 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  <Button
                    className="w-full text-xs"
                    variant={plan.highlight ? "default" : "outline"}
                    size="sm"
                    disabled={selecting !== null}
                    onClick={() => {
                      if (trialExpired || canceled) {
                        // No trial — go straight to Stripe checkout
                        const links = isAnnual ? stripeAnnualPaymentLinks : stripePaymentLinks;
                        const url = links[plan.tier];
                        if (url) window.open(url, "_blank");
                      } else {
                        // New user — start 90-day free trial (no payment yet)
                        handleSelectPlan(plan.tier);
                      }
                    }}
                  >
                    {selecting === plan.tier
                      ? "Starting trial…"
                      : trialExpired || canceled
                        ? "Subscribe now"
                        : "Start free trial"}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
            );
          })}
        </div>

        {/* Contact link */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-8"
        >
          <a
            href="mailto:hello@shifmd.com"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            Talk to us first
          </a>
        </motion.div>
      </div>
    </div>
  );
};

export default PlanSelection;
