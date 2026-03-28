import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Loader2, CheckCircle2, Globe, Lock, ScrollText } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useTeamRules } from "@/hooks/useTeamRules";

const ADMIN_PROMPTS = [
  "Ensure Dr. Chen has no evening shifts this month",
  "Distribute on-call evenly across MDs and PAs",
  "Minimize weekend shifts for part-time staff",
  "Keep Mondays fully staffed — at least 4 providers",
];

const PROVIDER_PROMPTS = [
  "I prefer morning shifts this month",
  "Please avoid back-to-back on-call shifts",
  "I'd like fewer weekend shifts if possible",
  "Can I swap my Friday evening for a Monday morning?",
];

type Phase = "prompt" | "generating" | "done";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerate: (prompt: string, isPublic: boolean) => void;
  mode?: "admin" | "provider";
  skipPrompt?: boolean;
}

export default function GenerateScheduleDialog({ open, onOpenChange, onGenerate, mode = "admin", skipPrompt = false }: Props) {
  const [prompt, setPrompt] = useState("");
  const [isPublic, setIsPublic] = useState(mode === "provider");
  const [phase, setPhase] = useState<Phase>("prompt");
  const [stepIndex, setStepIndex] = useState(0);

  const { data: dbTeamRules = [] } = useTeamRules();
  const activeTeamRules = dbTeamRules.filter((r) => r.active);

  const EXAMPLE_PROMPTS = mode === "admin" ? ADMIN_PROMPTS : PROVIDER_PROMPTS;
  const isProvider = mode === "provider";
  const autoStarted = useRef(false);

  // Auto-start generation when skipPrompt is true (admin first-generation)
  useEffect(() => {
    if (open && skipPrompt && mode === "admin" && !autoStarted.current) {
      autoStarted.current = true;
      handleGenerate();
    }
    if (!open) {
      autoStarted.current = false;
    }
  }, [open, skipPrompt]);

  const ADMIN_STEPS = [
    "Analyzing provider availability…",
    "Applying rotation patterns…",
    ...(activeTeamRules.length > 0 ? ["Enforcing custom team rules…"] : []),
    "Checking provider preferences…",
    "Distributing on-call shifts fairly…",
    "Checking leave bank constraints…",
    "Optimizing coverage gaps…",
    "Finalizing schedule…",
  ];

  const PROVIDER_STEPS = [
    "Reviewing your preferences…",
    "Checking schedule constraints…",
    ...(activeTeamRules.length > 0 ? ["Applying team rules…"] : []),
    "Finding optimal suggestions…",
    "Generating recommendations…",
  ];

  const GENERATION_STEPS = mode === "admin" ? ADMIN_STEPS : PROVIDER_STEPS;

  const handleGenerate = () => {
    setPhase("generating");
    setStepIndex(0);

    // Animate through steps
    let i = 0;
    const interval = setInterval(() => {
      i++;
      if (i < GENERATION_STEPS.length) {
        setStepIndex(i);
      } else {
        clearInterval(interval);
        setPhase("done");
        setTimeout(() => {
          onGenerate(prompt, isPublic);
          setPhase("prompt");
          setPrompt("");
          setIsPublic(false);
          setStepIndex(0);
          onOpenChange(false);
        }, 800);
      }
    }, 600);
  };

  const handleClose = (val: boolean) => {
    if (phase === "generating") return; // prevent closing during generation
    if (!val) {
      setPhase("prompt");
      setPrompt("");
      setIsPublic(false);
      setStepIndex(0);
    }
    onOpenChange(val);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <AnimatePresence mode="wait">
          {phase === "prompt" && (
            <motion.div
              key="prompt"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  {isProvider ? "Suggest Schedule Changes" : "Generate Schedule"}
                </DialogTitle>
                <DialogDescription>
                  {isProvider
                    ? "Tell the AI what you'd prefer. Your suggestion can be shared with the team and admin."
                    : "Optionally add instructions to guide the AI scheduler. Leave blank for default generation."}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-4 space-y-3">
                <Textarea
                  placeholder={isProvider ? "e.g. I'd prefer not to work evenings next week…" : "e.g. Make sure no one works more than 3 evening shifts this month…"}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="min-h-[100px] resize-none"
                />
                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLE_PROMPTS.map((ex) => (
                    <Badge
                      key={ex}
                      variant="outline"
                      className="cursor-pointer hover:bg-accent transition-colors text-[11px]"
                      onClick={() => setPrompt(ex)}
                    >
                      {ex}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Active Team Rules Indicator */}
              {activeTeamRules.length > 0 && (
                <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/30">
                  <ScrollText className="w-4 h-4 text-primary shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{activeTeamRules.length} team rule{activeTeamRules.length !== 1 ? "s" : ""} active</p>
                    <p className="text-[11px] text-muted-foreground">
                      {activeTeamRules.slice(0, 2).map((r) => r.name).join(", ")}
                      {activeTeamRules.length > 2 && ` +${activeTeamRules.length - 2} more`}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px]">Auto-applied</Badge>
                </div>
              )}

              <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/30">
                {isPublic ? (
                  <Globe className="w-4 h-4 text-primary shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-muted-foreground shrink-0" />
                )}
                <div className="flex-1">
                  <Label htmlFor="public-toggle" className="text-sm font-medium cursor-pointer">
                    Share with team
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    {isPublic
                      ? "Your request will be visible to all providers for feedback"
                      : "Only admins will see this request"}
                  </p>
                </div>
                <Switch id="public-toggle" checked={isPublic} onCheckedChange={setIsPublic} />
              </div>

              <DialogFooter className="mt-6">
                <Button variant="outline" onClick={() => handleClose(false)}>
                  Cancel
                </Button>
                <Button onClick={handleGenerate} className="gap-2">
                  <Sparkles className="w-4 h-4" />
                  {isProvider ? "Submit Suggestion" : "Generate"}
                </Button>
              </DialogFooter>
            </motion.div>
          )}

          {phase === "generating" && (
            <motion.div
              key="generating"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col items-center py-8 gap-6"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              >
                <Sparkles className="w-10 h-10 text-primary" />
              </motion.div>

              <div className="space-y-2 w-full max-w-xs">
                {GENERATION_STEPS.map((step, i) => (
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{
                      opacity: i <= stepIndex ? 1 : 0.3,
                      x: 0,
                    }}
                    transition={{ delay: i * 0.05, duration: 0.2 }}
                    className="flex items-center gap-2 text-sm"
                  >
                    {i < stepIndex ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : i === stepIndex ? (
                      <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-border shrink-0" />
                    )}
                    <span className={i <= stepIndex ? "text-foreground" : "text-muted-foreground"}>
                      {step}
                    </span>
                  </motion.div>
                ))}
              </div>

              {prompt && (
                <div className="text-xs text-muted-foreground text-center max-w-xs px-4">
                  <span className="font-medium">Custom instructions:</span> "{prompt.slice(0, 80)}{prompt.length > 80 ? "…" : ""}"
                </div>
              )}
            </motion.div>
          )}

          {phase === "done" && (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="flex flex-col items-center py-10 gap-3"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 15 }}
              >
                <CheckCircle2 className="w-12 h-12 text-emerald-500" />
              </motion.div>
              <p className="text-lg font-semibold">{isProvider ? "Suggestion Submitted" : "Schedule Generated"}</p>
              <p className="text-sm text-muted-foreground">{isProvider ? "Your team can now see it" : "Applying changes…"}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
