import { useState, useMemo } from "react";
import { Sun, Moon, Sunset, Phone, Clock, Check, AlertTriangle, Info } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  type ShiftType, type ShiftAssignment,
  shiftTypes, shiftDurationHours, shiftHourRanges,
  getAvailableHours, formatHour, staffMembers,
} from "@/lib/mockData";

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
  schedule?: Record<string, ShiftAssignment[]>;
  selfId?: string;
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
  schedule,
  selfId,
}: CoverageRequestDialogProps) => {
  const { toast } = useToast();
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // Detect which shifts the provider is already working on this day
  const myShiftsOnDay = useMemo(() => {
    if (!schedule || !selfId || day === null) return [];
    const shifts: ShiftType[] = [];
    for (const s of shiftTypes) {
      const assignments = schedule[`${day}-${s}`] || [];
      if (assignments.some(a => a.staffId === selfId)) {
        shifts.push(s);
      }
    }
    return shifts;
  }, [schedule, selfId, day]);

  // Calculate available hours (non-overlapping)
  const availability = useMemo(() => {
    if (!shift) return null;
    if (myShiftsOnDay.length === 0) {
      const range = shiftHourRanges[shift];
      return {
        availableStart: range.start,
        availableEnd: range.end,
        hours: range.end - range.start,
        isPartial: false,
      };
    }
    return getAvailableHours(shift, myShiftsOnDay);
  }, [shift, myShiftsOnDay]);

  // Estimate dollar value
  const estimatedValue = useMemo(() => {
    if (!selfId || !availability) return null;
    const me = staffMembers.find(s => s.id === selfId);
    if (!me?.hourlyRate) return null;
    return Math.round(me.hourlyRate * availability.hours);
  }, [selfId, availability]);

  if (!shift || day === null) return null;

  const Icon = shiftIcons[shift];
  const needed = Math.max(0, required - currentStaffed);
  const isBlocked = availability === null;
  const isPartial = availability?.isPartial ?? false;

  const handleSubmit = () => {
    if (isBlocked) return;
    setSubmitted(true);
    const coverageLabel = isPartial
      ? `${formatHour(availability!.availableStart)} – ${formatHour(availability!.availableEnd)} (${availability!.hours}h)`
      : "full shift";
    toast({
      title: "Coverage Request Submitted",
      description: `You've offered ${coverageLabel} coverage for ${month} ${day} — ${shift} shift.`,
    });
    setTimeout(() => {
      setSubmitted(false);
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

          {/* Overlap detection results */}
          {isBlocked ? (
            // Fully blocked — can't pick up
            <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/25">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-700">Shift Conflict</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  You're already working <span className="font-semibold">{myShiftsOnDay.join(", ")}</span> on {month} {day}, which fully overlaps this {shift} shift. No available hours to pick up.
                </p>
              </div>
            </div>
          ) : isPartial ? (
            // Partial overlap — show available window
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-500/8 border border-amber-500/20">
                <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-amber-700">Partial Overlap</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    You're working <span className="font-semibold">{myShiftsOnDay.join(", ")}</span> on this day, so you can only cover the non-overlapping hours.
                  </p>
                </div>
              </div>

              {/* Available window */}
              <div className="p-3 rounded-lg bg-secondary/5 border border-secondary/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-secondary" />
                    <div>
                      <p className="text-sm font-bold text-secondary">
                        {formatHour(availability!.availableStart)} – {formatHour(availability!.availableEnd)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {availability!.hours} hours available
                      </p>
                    </div>
                  </div>
                  {estimatedValue && (
                    <Badge variant="secondary" className="text-xs bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                      ~${estimatedValue}
                    </Badge>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground mt-2">
                  The remaining {shiftDurationHours[shift] - availability!.hours}h will stay open for another provider to cover.
                </p>
              </div>
            </div>
          ) : (
            // No overlap — full shift available
            <div className="p-3 rounded-lg bg-secondary/5 border border-secondary/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-secondary" />
                  <div>
                    <p className="text-sm font-bold">Full Shift</p>
                    <p className="text-[11px] text-muted-foreground">
                      {shiftTimes[shift]} ({shiftDurationHours[shift]}h)
                    </p>
                  </div>
                </div>
                {estimatedValue && (
                  <Badge variant="secondary" className="text-xs bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                    ~${estimatedValue}
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Notes */}
          {!isBlocked && (
            <div className="space-y-2">
              <Label className="text-sm">Notes (optional)</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={isPartial
                  ? `e.g. I can cover ${formatHour(availability!.availableStart)} – ${formatHour(availability!.availableEnd)}`
                  : "e.g. Happy to help out!"}
                className="text-sm min-h-[60px] resize-none"
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {isBlocked ? "Close" : "Cancel"}
          </Button>
          {!isBlocked && (
            <Button onClick={handleSubmit} className="gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/90">
              <Check className="w-4 h-4" />
              {isPartial
                ? `Cover ${availability!.hours}h (${formatHour(availability!.availableStart)} – ${formatHour(availability!.availableEnd)})`
                : "Cover Full Shift"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CoverageRequestDialog;
