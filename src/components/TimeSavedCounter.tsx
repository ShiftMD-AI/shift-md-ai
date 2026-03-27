import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, TrendingUp, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "shiftmd_time_saved";

function getStoredMinutes(): number {
  try {
    return parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10);
  } catch { return 0; }
}

function addMinutes(mins: number) {
  const current = getStoredMinutes();
  localStorage.setItem(STORAGE_KEY, String(current + mins));
}

export function useTimeSaved() {
  const [minutes, setMinutes] = useState(getStoredMinutes);

  const add = (mins: number) => {
    addMinutes(mins);
    setMinutes((prev) => prev + mins);
  };

  return { minutes, add };
}

interface TimeSavedCounterProps {
  minutes: number;
  className?: string;
}

const TimeSavedCounter = ({ minutes, className }: TimeSavedCounterProps) => {
  const [flash, setFlash] = useState(false);
  const [prevMinutes, setPrevMinutes] = useState(minutes);

  useEffect(() => {
    if (minutes > prevMinutes) {
      setFlash(true);
      const t = setTimeout(() => setFlash(false), 1500);
      setPrevMinutes(minutes);
      return () => clearTimeout(t);
    }
  }, [minutes, prevMinutes]);

  if (minutes === 0) return null;

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const display = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        title="Time saved vs. manual scheduling"
        className={cn(
          "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-default",
          flash ? "bg-secondary/20 text-secondary" : "bg-muted text-muted-foreground",
          className
        )}
      >
        {flash ? <Zap className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
        <span>{display} saved</span>
        {flash && (
          <motion.span
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-secondary"
          >
            <TrendingUp className="w-3 h-3" />
          </motion.span>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

export default TimeSavedCounter;
