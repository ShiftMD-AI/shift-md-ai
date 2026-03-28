import { useState, forwardRef } from "react";
import { motion } from "framer-motion";
import { Sparkles, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ScheduleFeedbackBarProps {
  onRegenerate: (feedback: string) => void;
  isGenerating: boolean;
  onDismiss: () => void;
}

const ScheduleFeedbackBar = forwardRef<HTMLInputElement, ScheduleFeedbackBarProps>(
  ({ onRegenerate, isGenerating, onDismiss }, ref) => {
    const [feedback, setFeedback] = useState("");

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!feedback.trim() || isGenerating) return;
      onRegenerate(feedback.trim());
      setFeedback("");
    };

    return (
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        className="rounded-lg border border-secondary/20 bg-secondary/5 p-3"
      >
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-secondary" />
            Not quite right?
          </p>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={onDismiss}
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            ref={ref}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder='e.g. "Too many evening shifts for Dr. Chen"'
            disabled={isGenerating}
            className="text-sm h-9"
          />
          <Button
            type="submit"
            size="sm"
            disabled={!feedback.trim() || isGenerating}
            className="gap-1.5 shrink-0 bg-secondary text-secondary-foreground hover:bg-secondary/90"
          >
            {isGenerating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            Re-Generate
          </Button>
        </form>
      </motion.div>
    );
  }
);

ScheduleFeedbackBar.displayName = "ScheduleFeedbackBar";
export default ScheduleFeedbackBar;
