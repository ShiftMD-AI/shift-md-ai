import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Stethoscope, X, Sparkles, Calendar, Users, ArrowRight, Mail } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CaptureContext } from "@/hooks/useDemoEmailCapture";

interface DemoEmailCaptureProps {
  open: boolean;
  context: CaptureContext | null;
  onSubmit: (email: string) => Promise<void>;
  onDismiss: () => void;
}

const contextCopy: Record<CaptureContext, { headline: string; subtext: string }> = {
  schedule_generated: {
    headline: "Your AI schedule is ready!",
    subtext: "Want to keep this schedule and use AI generation for your real clinic? Enter your email to get started.",
  },
  start_for_real: {
    headline: "Let's set up your clinic",
    subtext: "Enter your email and we'll send you everything you need to get started with ShiftMD.",
  },
  profile_billing: {
    headline: "Ready to upgrade?",
    subtext: "Enter your email and we'll send you pricing details and a personalized setup link.",
  },
  demo_reset: {
    headline: "Don't lose your progress",
    subtext: "Demo data resets periodically. Enter your email to save your work and start with a real account.",
  },
  time_in_demo: {
    headline: "Enjoying ShiftMD?",
    subtext: "You've been exploring for a few minutes. Enter your email to start your 90-day free trial.",
  },
  availability_submitted: {
    headline: "Nice — availability submitted!",
    subtext: "In a real account, your team submits availability and AI handles the rest. Enter your email to try it.",
  },
};

const DemoEmailCapture = ({ open, context, onSubmit, onDismiss }: DemoEmailCaptureProps) => {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const copy = context ? contextCopy[context] : contextCopy.time_in_demo;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || submitting) return;
    setSubmitting(true);
    await onSubmit(email);
    setSubmitting(false);
    setSubmitted(true);
  };

  const handleClose = () => {
    if (submitted) {
      setSubmitted(false);
      setEmail("");
    }
    onDismiss();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="sm:max-w-md p-0 gap-0 overflow-hidden [&>button:last-child]:hidden">
        <AnimatePresence mode="wait">
          {!submitted ? (
            <motion.div
              key="capture"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {/* Header gradient */}
              <div className="bg-gradient-to-br from-secondary/20 via-secondary/10 to-transparent px-6 pt-6 pb-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
                    <Stethoscope className="w-5 h-5 text-secondary-foreground" />
                  </div>
                  <button
                    onClick={handleClose}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/5 transition-colors"
                  >
                    <X className="w-4 h-4 text-muted-foreground" />
                  </button>
                </div>
                <h2 className="text-lg font-bold">{copy.headline}</h2>
                <p className="text-sm text-muted-foreground mt-1">{copy.subtext}</p>
              </div>

              {/* Value props */}
              <div className="px-6 py-4 space-y-2.5">
                {[
                  { icon: Sparkles, text: "AI-powered schedule generation" },
                  { icon: Calendar, text: "Automated availability collection" },
                  { icon: Users, text: "Team management & shift swaps" },
                ].map(({ icon: Icon, text }) => (
                  <div key={text} className="flex items-center gap-2.5 text-sm">
                    <Icon className="w-4 h-4 text-secondary shrink-0" />
                    <span>{text}</span>
                  </div>
                ))}
              </div>

              {/* Email form */}
              <form onSubmit={handleSubmit} className="px-6 pb-6 space-y-3">
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@clinic.com"
                    required
                    className="pl-10"
                    autoFocus
                  />
                </div>
                <Button
                  type="submit"
                  disabled={!email.trim() || submitting}
                  className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-2"
                >
                  {submitting ? "Sending..." : "Start free trial"}
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <p className="text-[11px] text-center text-muted-foreground">
                  90-day free trial. Cancel anytime.
                </p>
              </form>
            </motion.div>
          ) : (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-6 text-center space-y-4"
            >
              <div className="w-14 h-14 rounded-full bg-secondary/20 mx-auto flex items-center justify-center">
                <Mail className="w-7 h-7 text-secondary" />
              </div>
              <div>
                <h2 className="text-lg font-bold">Check your inbox!</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  We sent a getting-started guide to <span className="font-medium text-foreground">{email}</span>. Keep exploring the demo in the meantime!
                </p>
              </div>
              <Button
                onClick={handleClose}
                variant="outline"
                className="w-full"
              >
                Continue exploring
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
};

export default DemoEmailCapture;
