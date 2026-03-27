import { useState } from "react";
import { Info, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useDemoCapture } from "@/contexts/DemoEmailCaptureContext";

const DemoTimerBanner = () => {
  const { toast } = useToast();
  const { triggerCapture, capturedEmail } = useDemoCapture();
  const [resetting, setResetting] = useState(false);

  const handleReset = async () => {
    // Capture email before reset if not already captured
    if (!capturedEmail) {
      triggerCapture("demo_reset");
    }
    setResetting(true);
    try {
      await supabase.functions.invoke("reset-demo");
      localStorage.removeItem("shiftmd_demo_last_reset");
      toast({ title: "Demo Reset", description: "Data refreshed. Reload the page to see changes." });
      setTimeout(() => window.location.reload(), 1000);
    } catch (err: any) {
      toast({ title: "Reset Failed", description: err?.message || "Try again.", variant: "destructive" });
    }
    setResetting(false);
  };

  return (
    <div className="w-full px-3 py-1.5 flex items-center justify-center gap-2 text-xs font-medium bg-muted text-muted-foreground">
      <Info className="w-3.5 h-3.5" />
      <span>Demo mode — data resets periodically</span>
      <button
        onClick={handleReset}
        disabled={resetting}
        className="flex items-center gap-1 ml-2 px-2 py-0.5 rounded bg-background border border-border hover:bg-muted-foreground/10 transition-colors disabled:opacity-50"
      >
        <RotateCcw className={`w-3 h-3 ${resetting ? "animate-spin" : ""}`} />
        {resetting ? "Resetting…" : "Reset Now"}
      </button>
    </div>
  );
};

export default DemoTimerBanner;
