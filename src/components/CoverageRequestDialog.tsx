import { useState } from "react";
import { Sun, Moon, Sunset, Phone, Clock, Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { ShiftType } from "@/lib/mockData";

const shiftIcons: Record<ShiftType, typeof Sun> = {
  Morning: Sun,
  Mid: Sunset,
  Evening: Moon,
  "On-Call": Phone,
};

const shiftTimes: Record<ShiftType, string> = {
  Morning: "8:00 AM – 4:00 PM",
  Mid: "12:00 PM – 12:00 AM",
  Evening: "4:00 PM – 12:00 AM",
  "On-Call": "10:00 PM – 6:00 AM",
};

interface CoverageRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  day: number | null;
  month: string;
  shift: ShiftType | null;
  currentStaffed: number;
  required: number;
  location?: string;
}

const CoverageRequestDialog = ({
  open,
  onOpenChange,
  day,
  month,
  shift,
  currentStaffed,
  required,
  location,
}: CoverageRequestDialogProps) => {
  const { toast } = useToast();
  const [coverageType, setCoverageType] = useState<"full" | "partial">("full");
  const [partialHours, setPartialHours] = useState("4");
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (!shift || day === null) return null;

  const Icon = shiftIcons[shift];
  const needed = Math.max(0, required - currentStaffed);

  const handleSubmit = () => {
    setSubmitted(true);
    toast({
      title: "Coverage Request Submitted",
      description: `You've offered ${coverageType === "full" ? "full" : `partial (${partialHours}h)`} coverage for ${month} ${day} — ${shift} shift.`,
    });
    setTimeout(() => {
      setSubmitted(false);
      setCoverageType("full");
      setPartialHours("4");
      setNotes("");
      onOpenChange(false);
    }, 1500);
  };

  if (submitted) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-sm">
          <div className="py-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-secondary/20 mx-auto flex items-center justify-center">
              <Check className="w-7 h-7 text-secondary" />
            </div>
            <p className="text-lg font-bold">Request Submitted</p>
            <p className="text-sm text-muted-foreground">Your admin will be notified. Thank you!</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon className="w-5 h-5" />
            Pick Up Open Shift
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Shift details */}
          <div className="flex items-center gap-3 p-3 rounded-lg bg-destructive/5 border border-destructive/20">
            <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
              <Icon className="w-5 h-5 text-destructive" />
            </div>
            <div>
              <p className="text-sm font-semibold">{month} {day} — {shift} Shift</p>
              <p className="text-xs text-muted-foreground">{shiftTimes[shift]}</p>
              {location && <p className="text-xs text-muted-foreground">{location}</p>}
              <Badge variant="outline" className="text-[10px] mt-1 text-destructive border-destructive/30">
                {needed} more needed ({currentStaffed}/{required} filled)
              </Badge>
            </div>
          </div>

          {/* Coverage type */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Coverage Type</Label>
            <RadioGroup value={coverageType} onValueChange={(v) => setCoverageType(v as "full" | "partial")} className="space-y-2">
              <label className={cn(
                "flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors",
                coverageType === "full" ? "border-secondary bg-secondary/5" : "border-border hover:bg-muted/30"
              )}>
                <RadioGroupItem value="full" />
                <div>
                  <p className="text-sm font-medium">Full Shift</p>
                  <p className="text-xs text-muted-foreground">Cover the entire {shiftTimes[shift]} shift</p>
                </div>
              </label>
              <label className={cn(
                "flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors",
                coverageType === "partial" ? "border-secondary bg-secondary/5" : "border-border hover:bg-muted/30"
              )}>
                <RadioGroupItem value="partial" />
                <div className="flex-1">
                  <p className="text-sm font-medium">Partial Shift</p>
                  <p className="text-xs text-muted-foreground">Cover part of the shift</p>
                </div>
              </label>
            </RadioGroup>
          </div>

          {/* Partial hours selector */}
          {coverageType === "partial" && (
            <div className="space-y-2">
              <Label className="text-sm">How many hours can you cover?</Label>
              <div className="flex gap-2">
                {["2", "3", "4", "5", "6"].map((h) => (
                  <Button
                    key={h}
                    size="sm"
                    variant={partialHours === h ? "default" : "outline"}
                    className="flex-1 text-xs"
                    onClick={() => setPartialHours(h)}
                  >
                    {h}h
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-2">
            <Label className="text-sm">Notes (optional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. I can start at 10am instead of 8am"
              className="text-sm min-h-[60px] resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} className="gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/90">
            <Check className="w-4 h-4" />
            Submit for Coverage
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CoverageRequestDialog;
