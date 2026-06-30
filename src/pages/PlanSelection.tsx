import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Stethoscope, Check, MessageSquare, ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { stripePaymentLinks, stripeAnnualPaymentLinks } from "@/lib/stripePlans";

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
    monthlyPrice: 98,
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
    monthlyPrice: 158,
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
    monthlyPrice: 238,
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
    monthlyPrice: 338,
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
    monthlyPrice: 438,
    features: [
      "Everything included",
      "Unlimited locations",
      "API access",
      "Custom integrations",
      "Dedicated account manager",
    ],
  },
];

const getAnnualTotal = (monthly: number) => monthly * 10;
const getAnnualMonthly = (monthly: number) => Math.round(getAnnualTotal(monthly) / 12);

const PlanSelection = () => {
  const navigate = useNavigate();
  const [isAnnual, setIsAnnual] = useState(false);

  const handleSelectPlan = (tier: PlanCard["tier"]) => {
    trackEvent("plan_selected", { tier, billing: isAnnual ? "annual" : "monthly" });
    const links = isAnnual ? stripeAnnualPaymentLinks : stripePaymentLinks;
    const url = links[tier];
    if (url) {
      // Open Stripe checkout — after payment Stripe redirects to /login?signup=1&plan=TIER
      window.location.href = url;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Nav */}
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-14 flex items-center justify-between">
          <button onClick={() => navigate("/")} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary">
              <Stethoscope className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight leading-none">ShiftMD</h1>
              <p className="text-[10px] text-muted-foreground leading-none mt-0.5">AI Scheduling</p>
            </div>
          </button>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/login")}>
              Sign In
            </Button>
            <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => navigate("/")}>
              <ArrowLeft className="w-3.5 h-3.5" />Back
            </Button>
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
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
            Choose your plan
          </h2>
          <p className="mt-3 text-muted-foreground text-sm md:text-base">
            Start scheduling smarter today. All plans include a 90-day money-back guarantee.
          </p>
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
                      onClick={() => handleSelectPlan(plan.tier)}
                    >
                      Get Started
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
