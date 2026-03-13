import { useState, useEffect, useCallback } from "react";
import { Timer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

const DEMO_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const STORAGE_KEY = "shiftmd_demo_start";

function getTimeRemaining(): number {
  const start = localStorage.getItem(STORAGE_KEY);
  if (!start) {
    localStorage.setItem(STORAGE_KEY, Date.now().toString());
    return DEMO_DURATION_MS;
  }
  const elapsed = Date.now() - parseInt(start, 10);
  return Math.max(0, DEMO_DURATION_MS - elapsed);
}

function formatTime(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

const DemoTimerBanner = () => {
  const [remaining, setRemaining] = useState(getTimeRemaining);
  const [expired, setExpired] = useState(false);
  const { signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const interval = setInterval(() => {
      const r = getTimeRemaining();
      setRemaining(r);
      if (r <= 0) {
        setExpired(true);
        clearInterval(interval);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleSignUp = useCallback(() => {
    // Sign out demo user and go to plan selection
    signOut().then(() => navigate("/plan-selection"));
  }, [signOut, navigate]);

  const handleContact = useCallback(() => {
    window.location.href = "mailto:Sales@shiftmd.co?subject=Demo%20Extension%20Request";
  }, []);

  const urgency = remaining < 2 * 60 * 1000; // under 2 min

  return (
    <>
      {/* Countdown banner */}
      <div
        className={`w-full px-3 py-1.5 flex items-center justify-center gap-2 text-xs font-semibold transition-colors ${
          urgency
            ? "bg-destructive text-destructive-foreground"
            : "bg-[hsl(30,90%,50%)] text-white"
        }`}
      >
        <Timer className="w-3.5 h-3.5" />
        <span>
          Demo expires in <span className="font-mono tabular-nums">{formatTime(remaining)}</span>
        </span>
      </div>

      {/* Expiry dialog */}
      <Dialog open={expired} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md" onPointerDownOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="text-lg">Demo Session Expired</DialogTitle>
            <DialogDescription className="text-sm">
              Your 15-minute demo has ended. Sign up for a plan to continue using ShiftMD, or contact our sales team for an extended demo.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-col sm:flex-row gap-2 mt-4">
            <Button onClick={handleSignUp} className="flex-1">
              Sign Up for a Plan
            </Button>
            <Button variant="outline" onClick={handleContact} className="flex-1">
              Contact Sales
            </Button>
          </DialogFooter>
          <p className="text-[11px] text-muted-foreground text-center mt-1">
            Sales@shiftmd.co
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default DemoTimerBanner;
