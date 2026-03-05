import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Stethoscope, Check, MessageSquare } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface PlanCard {
  tier: "small" | "growing" | "mid" | "large" | "enterprise";
  name: string;
  subtitle: string;
  price: string;
  priceDetail: string;
  features: string[];
  highlight?: boolean;
}

const plans: PlanCard[] = [
  {
    tier: "small",
    name: "Small Practice",
    subtitle: "1–5 providers",
    price: "$299",
    priceDetail: "/mo",
    features: [
      "Up to 5 provider schedules",
      "AI schedule generation",
      "Shift swap requests",
      "Basic reporting",
      "Email support",
    ],
  },
  {
    tier: "growing",
    name: "Growing Practice",
    subtitle: "6–15 providers",
    price: "$599",
    priceDetail: "/mo",
    features: [
      "Up to 15 provider schedules",
      "AI schedule generation",
      "Shift swaps & trade board",
      "Advanced reporting",
      "Priority email support",
    ],
  },
  {
    tier: "mid",
    name: "Mid-Size Group",
    subtitle: "16–40 providers",
    price: "$999",
    priceDetail: "/mo",
    features: [
      "Up to 40 provider schedules",
      "Multi-location support",
      "Custom rotation rules",
      "Analytics dashboard",
      "Dedicated onboarding",
    ],
    highlight: true,
  },
  {
    tier: "large",
    name: "Large Group",
    subtitle: "41–100 providers",
    price: "$1,999",
    priceDetail: "/mo",
    features: [
      "Up to 100 provider schedules",
      "Multi-location & departments",
      "API access",
      "Custom integrations",
      "Dedicated success manager",
    ],
  },
  {
    tier: "enterprise",
    name: "Enterprise",
    subtitle: "100+ providers",
    price: "Custom",
    priceDetail: "",
    features: [
      "Unlimited providers",
      "SSO & SAML",
      "Custom SLA",
      "White-glove onboarding",
      "24/7 phone support",
    ],
  },
];

interface PlanSelectionProps {
  trialExpired?: boolean;
}

const PlanSelection = ({ trialExpired = false }: PlanSelectionProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [selecting, setSelecting] = useState<string | null>(null);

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

    toast({ title: "Welcome to ShiftMD!", description: "Your 90-day free trial has started." });
    navigate("/");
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
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
            Choose your plan to get started
          </h2>
          <p className="mt-3 text-muted-foreground text-sm md:text-base">
            Your first 90 days are free. No credit card required until day 91.
          </p>
        </motion.div>

        {/* Plan cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 w-full max-w-6xl">
          {plans.map((plan, i) => (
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
                    <span className="text-2xl font-bold tracking-tight">{plan.price}</span>
                    <span className="text-xs text-muted-foreground">{plan.priceDetail}</span>
                  </div>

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
                    onClick={() => handleSelectPlan(plan.tier)}
                  >
                    {selecting === plan.tier ? "Starting trial…" : "Start free trial"}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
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
