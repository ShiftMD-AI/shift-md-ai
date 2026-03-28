import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Stethoscope, Users, Sparkles, ArrowRight, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

const SEEN_KEY = "shiftmd_walkthrough_seen";

const steps = [
  {
    icon: Stethoscope,
    title: "Welcome to ShiftMD!",
    description: "Let's get your clinic set up in under 60 seconds. We'll walk you through the three things you need to do.",
    color: "bg-primary text-primary-foreground",
  },
  {
    icon: Users,
    title: "Step 1: Add your team",
    description: "Head to Settings to name your clinic, then add your providers. You can import a CSV of your current schedule or add staff one by one.",
    action: { label: "Go to Settings", href: "/settings" },
    color: "bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400",
  },
  {
    icon: Sparkles,
    title: "Step 2: Generate a schedule",
    description: "Once your team is added, hit the AI Generate button on the Schedule page. ShiftMD will create a fair schedule in seconds.",
    action: { label: "Go to Schedule", href: "/dashboard" },
    color: "bg-secondary/10 text-secondary",
  },
];

export default function OnboardingWalkthrough() {
  const { isDemo, user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (isDemo || !user) return;
    // Only show for new users who haven't seen the walkthrough
    const seen = localStorage.getItem(SEEN_KEY);
    if (seen) return;

    // Check if this is a fresh signup (created within last 5 minutes)
    const createdAt = user.created_at ? new Date(user.created_at).getTime() : 0;
    const isNewUser = Date.now() - createdAt < 5 * 60 * 1000;
    if (isNewUser) {
      setOpen(true);
    }
  }, [isDemo, user]);

  const handleClose = () => {
    localStorage.setItem(SEEN_KEY, "true");
    setOpen(false);
  };

  const handleNext = () => {
    if (step < steps.length - 1) {
      setStep(step + 1);
    } else {
      handleClose();
      navigate("/settings");
    }
  };

  const handleAction = () => {
    const action = steps[step].action;
    if (action) {
      handleClose();
      navigate(action.href);
    }
  };

  const current = steps[step];

  return (
    <Dialog open={open} onOpenChange={(val) => { if (!val) handleClose(); }}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="p-6"
          >
            {/* Close button */}
            <button
              onClick={handleClose}
              className="absolute right-4 top-4 text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Step indicator */}
            <div className="flex items-center gap-1.5 mb-6">
              {steps.map((_, i) => (
                <div
                  key={i}
                  className={`h-1 rounded-full transition-all duration-300 ${
                    i <= step ? "bg-secondary w-8" : "bg-border w-4"
                  }`}
                />
              ))}
            </div>

            {/* Icon */}
            <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl ${current.color} mb-4`}>
              <current.icon className="w-6 h-6" />
            </div>

            {/* Content */}
            <h3 className="text-lg font-bold tracking-tight mb-2">
              {current.title}
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed mb-6">
              {current.description}
            </p>

            {/* Actions */}
            <div className="flex items-center gap-2">
              {current.action ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleNext}
                  >
                    {step < steps.length - 1 ? "Next" : "Got it"}
                  </Button>
                  <Button
                    size="sm"
                    className="gap-1.5"
                    onClick={handleAction}
                  >
                    {current.action.label}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  className="gap-1.5"
                  onClick={handleNext}
                >
                  Let's go
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
