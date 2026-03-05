import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeftRight, ArrowRight, X, Plus, Send, Check, Repeat2,
  Sun, Moon, Sunset, Phone, User, Calendar, MessageSquare,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import {
  staffMembers, shiftTypes, shiftColorMap, roleColorMap, roleBadgeMap,
  type ShiftType, type ShiftAssignment, type Role,
} from "@/lib/mockData";

const shiftIcons: Record<ShiftType, typeof Sun> = {
  Morning: Sun, Mid: Sunset, Evening: Moon, "On-Call": Phone,
};

const shiftTimes: Record<ShiftType, string> = {
  Morning: "8AM–4PM", Mid: "12PM–12AM", Evening: "4PM–12AM", "On-Call": "10PM–6AM",
};

const SELF_ID = "1";
const selfStaff = staffMembers.find((s) => s.id === SELF_ID)!;

interface TradeShift {
  day: number;
  shift: ShiftType;
  staffId: string;
  staffName: string;
  role: Role;
}

interface TradeProposalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetShift?: TradeShift;
  schedule: Record<string, ShiftAssignment[]>;
}

const ShiftCard = ({
  shift,
  onRemove,
  empty,
  onAdd,
  label,
}: {
  shift?: TradeShift;
  onRemove?: () => void;
  empty?: boolean;
  onAdd?: () => void;
  label: string;
}) => {
  if (empty || !shift) {
    return (
      <button
        onClick={onAdd}
        className="w-full border-2 border-dashed border-border rounded-xl p-4 flex flex-col items-center justify-center gap-2 min-h-[120px] hover:border-primary/30 hover:bg-muted/30 transition-all group"
      >
        <Plus className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
        <span className="text-xs text-muted-foreground group-hover:text-primary transition-colors">{label}</span>
      </button>
    );
  }

  const Icon = shiftIcons[shift.shift];

  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="relative border border-border rounded-xl overflow-hidden bg-card"
    >
      {/* Shift color header */}
      <div className={cn("px-3 py-2 flex items-center gap-2", shiftColorMap[shift.shift])}>
        <Icon className="w-4 h-4" />
        <span className="text-xs font-bold">{shift.shift}</span>
        <span className="text-[10px] ml-auto opacity-70">{shiftTimes[shift.shift]}</span>
      </div>

      {/* Body */}
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold">
            {shift.staffName.split(" ").map(n => n[0]).join("").slice(0, 2)}
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight">{shift.staffName}</p>
            <Badge className={cn("text-[9px] mt-0.5", roleBadgeMap[shift.role])}>{shift.role}</Badge>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="w-3 h-3" />
          <span>Mar {shift.day}</span>
        </div>
      </div>

      {onRemove && (
        <button
          onClick={onRemove}
          className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-destructive/10 hover:bg-destructive/20 flex items-center justify-center transition-colors"
        >
          <X className="w-3 h-3 text-destructive" />
        </button>
      )}
    </motion.div>
  );
};

// Mini shift picker for selecting your own shifts to offer
const ShiftPicker = ({
  schedule,
  onSelect,
  onClose,
  excludeDay,
}: {
  schedule: Record<string, ShiftAssignment[]>;
  onSelect: (shift: TradeShift) => void;
  onClose: () => void;
  excludeDay?: number;
}) => {
  // Find all shifts where SELF is assigned
  const myShifts: TradeShift[] = [];
  for (let day = 1; day <= 31; day++) {
    if (day === excludeDay) continue;
    for (const st of shiftTypes) {
      const assignments = schedule[`${day}-${st}`] || [];
      const mine = assignments.find((a) => a.staffId === SELF_ID);
      if (mine) {
        myShifts.push({ day, shift: st, staffId: SELF_ID, staffName: selfStaff.name, role: selfStaff.role });
      }
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="border border-border rounded-xl bg-card p-3 space-y-2 max-h-[200px] overflow-y-auto"
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-muted-foreground">Pick a shift to offer</p>
        <button onClick={onClose}><X className="w-3.5 h-3.5 text-muted-foreground" /></button>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {myShifts.slice(0, 12).map((s) => {
          const Icon = shiftIcons[s.shift];
          return (
            <button
              key={`${s.day}-${s.shift}`}
              onClick={() => onSelect(s)}
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-border hover:border-primary/40 hover:bg-primary/5 transition-all text-left"
            >
              <div className={cn("w-5 h-5 rounded flex items-center justify-center", shiftColorMap[s.shift])}>
                <Icon className="w-3 h-3" />
              </div>
              <div>
                <p className="text-[11px] font-medium">Mar {s.day}</p>
                <p className="text-[9px] text-muted-foreground">{s.shift}</p>
              </div>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
};

const TradeProposalDialog = ({ open, onOpenChange, targetShift, schedule }: TradeProposalDialogProps) => {
  const { toast } = useToast();
  const [myOffer, setMyOffer] = useState<TradeShift | undefined>();
  const [showPicker, setShowPicker] = useState(false);
  const [reason, setReason] = useState("");
  const [sent, setSent] = useState(false);

  const isOneSided = !myOffer;
  const targetName = targetShift?.staffName?.split(" ").slice(-1)[0] || "";

  const handleSend = () => {
    setSent(true);
    setTimeout(() => {
      toast({
        title: "Trade Proposed!",
        description: myOffer
          ? `Swap offer sent to ${targetShift?.staffName}. They'll be notified.`
          : `Shift claim request sent to ${targetShift?.staffName}.`,
      });
      onOpenChange(false);
      setSent(false);
      setMyOffer(undefined);
      setReason("");
    }, 1200);
  };

  const handleClose = () => {
    onOpenChange(false);
    setSent(false);
    setMyOffer(undefined);
    setReason("");
    setShowPicker(false);
  };

  if (!targetShift) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[520px] p-0 overflow-hidden">
        {/* Header */}
        <div className="bg-sidebar px-5 py-4">
          <DialogHeader>
            <DialogTitle className="text-sidebar-primary-foreground flex items-center gap-2">
              <Repeat2 className="w-5 h-5 text-sidebar-primary" />
              Propose Trade
            </DialogTitle>
            <DialogDescription className="text-sidebar-foreground/60 text-xs">
              Fantasy-style shift swap — offer a trade to {targetShift.staffName}
            </DialogDescription>
          </DialogHeader>
        </div>

        <AnimatePresence mode="wait">
          {sent ? (
            <motion.div
              key="sent"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center py-12 px-6 gap-3"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.1 }}
                className="w-14 h-14 rounded-full bg-status-covered/15 flex items-center justify-center"
              >
                <Check className="w-7 h-7 text-status-covered" />
              </motion.div>
              <p className="text-sm font-semibold">Trade Proposal Sent!</p>
              <p className="text-xs text-muted-foreground text-center">
                {targetShift.staffName} will be notified. Once they accept, it goes to admin for final approval.
              </p>
            </motion.div>
          ) : (
            <motion.div key="form" className="px-5 py-4 space-y-4">
              {/* Trade cards — two column layout */}
              <div className="grid grid-cols-[1fr,auto,1fr] gap-3 items-start">
                {/* YOUR SIDE */}
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground text-center">You Give</p>
                  {myOffer ? (
                    <ShiftCard shift={myOffer} onRemove={() => { setMyOffer(undefined); setShowPicker(false); }} label="" />
                  ) : (
                    <ShiftCard empty onAdd={() => setShowPicker(true)} label="Add your shift" />
                  )}
                  {showPicker && !myOffer && (
                    <ShiftPicker
                      schedule={schedule}
                      onSelect={(s) => { setMyOffer(s); setShowPicker(false); }}
                      onClose={() => setShowPicker(false)}
                      excludeDay={targetShift.day}
                    />
                  )}
                </div>

                {/* Swap icon */}
                <div className="flex items-center justify-center pt-8">
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                    <ArrowLeftRight className="w-5 h-5 text-muted-foreground" />
                  </div>
                </div>

                {/* THEIR SIDE */}
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground text-center">You Get</p>
                  <ShiftCard shift={targetShift} label="" />
                </div>
              </div>

              {/* One-sided info */}
              {!myOffer && !showPicker && (
                <div className="text-xs text-muted-foreground text-center bg-muted/50 rounded-lg p-2">
                  <span className="font-medium">One-sided trade: </span>
                  You're asking {targetName} for their shift without offering one back. They can counter.
                </div>
              )}

              {/* Reason */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Add a note (optional)</label>
                <Textarea
                  placeholder={`Hey ${targetName}, any chance we could swap? I have a conflict that day...`}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="min-h-[60px] text-sm resize-none"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-1">
                <p className="text-[10px] text-muted-foreground">
                  {myOffer ? "Both must agree → admin approves" : "One-sided — they can counter-offer"}
                </p>
                <Button onClick={handleSend} className="gap-2">
                  <Send className="w-4 h-4" />
                  Propose Trade
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
};

export default TradeProposalDialog;
