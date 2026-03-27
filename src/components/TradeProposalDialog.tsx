import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeftRight, ArrowRight, X, Plus, Send, Check, Repeat2,
  User, Calendar, MessageSquare, Layers,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useCreateSwap } from "@/hooks/useShiftSwaps";
import { useAuth } from "@/contexts/AuthContext";
import { useStaffMembers } from "@/hooks/useStaffMembers";
import { SELF_ID, shiftIcons } from "@/lib/constants";
import {
  staffMembers, shiftTypes, shiftColorMap, roleColorMap, roleBadgeMap,
  type ShiftType, type ShiftAssignment, type Role,
} from "@/lib/mockData";


const shiftTimes: Record<ShiftType, string> = {
  Morning: "8AM–4PM", Mid: "12PM–12AM", Evening: "4PM–12AM", "On-Call": "10PM–6AM",
};

const selfStaff = staffMembers.find((s) => s.id === SELF_ID)!;

export interface TradeShift {
  day: number;
  shift: ShiftType;
  staffId: string;
  staffName: string;
  role: Role;
  coverage?: "full" | "first-half" | "second-half";
}

interface TradeProposalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetShift?: TradeShift;
  schedule: Record<string, ShiftAssignment[]>;
}

// Compact shift card
const ShiftCard = ({
  shift,
  onRemove,
  onCoverageChange,
}: {
  shift: TradeShift;
  onRemove?: () => void;
  onCoverageChange?: (c: "full" | "first-half" | "second-half") => void;
}) => {
  const Icon = shiftIcons[shift.shift];
  const cov = shift.coverage || "full";
  const isPartial = cov !== "full";

  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="relative border border-border rounded-xl overflow-hidden bg-card"
    >
      <div className={cn("px-2.5 py-1.5 flex items-center gap-1.5", shiftColorMap[shift.shift])}>
        <Icon className="w-3.5 h-3.5" />
        <span className="text-[11px] font-bold">{shift.shift}</span>
        {isPartial && (
          <Badge variant="outline" className="text-[8px] ml-auto bg-card/50 border-current/20">
            {cov === "first-half" ? "1st half" : "2nd half"}
          </Badge>
        )}
      </div>
      <div className="p-2.5 space-y-1.5">
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-[8px] font-bold">
            {shift.staffName.split(" ").map(n => n[0]).join("").slice(0, 2)}
          </div>
          <div>
            <p className="text-xs font-semibold leading-none">{shift.staffName.split(" ").slice(-1)[0]}</p>
            <Badge className={cn("text-[8px] mt-0.5 px-1 py-0", roleBadgeMap[shift.role])}>{shift.role}</Badge>
          </div>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <Calendar className="w-2.5 h-2.5" />Mar {shift.day}
        </div>
        {onCoverageChange && (
          <Select value={cov} onValueChange={(v) => onCoverageChange(v as any)}>
            <SelectTrigger className="h-6 text-[10px] w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="full" className="text-xs">Full shift</SelectItem>
              <SelectItem value="first-half" className="text-xs">First half only</SelectItem>
              <SelectItem value="second-half" className="text-xs">Second half only</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>
      {onRemove && (
        <button onClick={onRemove} className="absolute top-1 right-1 w-4 h-4 rounded-full bg-destructive/10 hover:bg-destructive/20 flex items-center justify-center">
          <X className="w-2.5 h-2.5 text-destructive" />
        </button>
      )}
    </motion.div>
  );
};

// Add button
const AddShiftButton = ({ onClick, label }: { onClick: () => void; label: string }) => (
  <button
    onClick={onClick}
    className="w-full border-2 border-dashed border-border rounded-xl p-3 flex flex-col items-center justify-center gap-1.5 min-h-[80px] hover:border-primary/30 hover:bg-muted/30 transition-all group"
  >
    <Plus className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
    <span className="text-[10px] text-muted-foreground group-hover:text-primary">{label}</span>
  </button>
);

// Mini shift picker
const ShiftPicker = ({
  schedule,
  onSelect,
  onClose,
  excludeDays,
}: {
  schedule: Record<string, ShiftAssignment[]>;
  onSelect: (shift: TradeShift) => void;
  onClose: () => void;
  excludeDays?: number[];
}) => {
  const myShifts: TradeShift[] = [];
  for (let day = 1; day <= 31; day++) {
    if (excludeDays?.includes(day)) continue;
    for (const st of shiftTypes) {
      const assignments = schedule[`${day}-${st}`] || [];
      if (assignments.find((a) => a.staffId === SELF_ID)) {
        myShifts.push({ day, shift: st, staffId: SELF_ID, staffName: selfStaff.name, role: selfStaff.role, coverage: "full" });
      }
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="border border-border rounded-xl bg-card p-2.5 space-y-2 max-h-[180px] overflow-y-auto">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold text-muted-foreground">Pick a shift</p>
        <button onClick={onClose}><X className="w-3 h-3 text-muted-foreground" /></button>
      </div>
      <div className="grid grid-cols-2 gap-1">
        {myShifts.slice(0, 12).map((s) => {
          const Icon = shiftIcons[s.shift];
          return (
            <button key={`${s.day}-${s.shift}`} onClick={() => onSelect(s)} className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-border hover:border-primary/40 hover:bg-primary/5 transition-all text-left">
              <div className={cn("w-4 h-4 rounded flex items-center justify-center", shiftColorMap[s.shift])}><Icon className="w-2.5 h-2.5" /></div>
              <div><p className="text-[10px] font-medium">Mar {s.day}</p><p className="text-[8px] text-muted-foreground">{s.shift}</p></div>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
};

const TradeProposalDialog = ({ open, onOpenChange, targetShift, schedule }: TradeProposalDialogProps) => {
  const { toast } = useToast();
  const { isDemo } = useAuth();
  const createSwap = useCreateSwap();
  const { data: staffList = [] } = useStaffMembers();
  // Multi-shift: arrays on both sides
  const [myOffers, setMyOffers] = useState<TradeShift[]>([]);
  const [theirShifts, setTheirShifts] = useState<TradeShift[]>([]);
  const [showMyPicker, setShowMyPicker] = useState(false);
  const [showTheirPicker, setShowTheirPicker] = useState(false);
  const [reason, setReason] = useState("");
  const [sent, setSent] = useState(false);

  // Initialize their side with the clicked target
  const initTheirShifts = targetShift && theirShifts.length === 0 ? [{ ...targetShift, coverage: "full" as const }] : theirShifts;

  const targetName = targetShift?.staffName?.split(" ").slice(-1)[0] || "";
  const isOneSided = myOffers.length === 0;
  const isMulti = myOffers.length > 1 || initTheirShifts.length > 1;
  const hasPartial = [...myOffers, ...initTheirShifts].some(s => s.coverage && s.coverage !== "full");

  const handleSend = async () => {
    // Find proposer staff member (self) from staff list
    const selfStaff = staffList.find(s => s.id === SELF_ID) || staffList[0];
    const firstOffer = myOffers[0];
    const firstRequest = initTheirShifts[0];

    if (!isDemo && selfStaff) {
      try {
        await createSwap.mutateAsync({
          proposerId: selfStaff.id,
          recipientId: targetShift?.staffId || undefined,
          offering: {
            date: firstOffer ? `Mar ${firstOffer.day}` : `Mar ${firstRequest?.day ?? 1}`,
            shift: firstOffer?.shift ?? firstRequest?.shift ?? "Morning",
          },
          requesting: firstRequest ? {
            date: `Mar ${firstRequest.day}`,
            shift: firstRequest.shift,
          } : undefined,
          reason: reason || "Shift trade request",
        });
      } catch {
        toast({ title: "Error", description: "Failed to create swap request.", variant: "destructive" });
        return;
      }
    }

    setSent(true);
    setTimeout(() => {
      const desc = isOneSided
        ? `Shift request sent${targetShift?.staffName ? ` to ${targetShift.staffName}` : ""}.`
        : `${myOffers.length}-for-${initTheirShifts.length} trade proposed${targetShift?.staffName ? ` to ${targetShift.staffName}` : ""}.`;
      toast({ title: "Trade Proposed!", description: desc });
      handleClose();
    }, 1200);
  };

  const handleClose = () => {
    onOpenChange(false);
    setSent(false);
    setMyOffers([]);
    setTheirShifts([]);
    setReason("");
    setShowMyPicker(false);
    setShowTheirPicker(false);
  };

  const addMyOffer = (s: TradeShift) => {
    setMyOffers(prev => [...prev, { ...s, coverage: "full" }]);
    setShowMyPicker(false);
  };

  const removeMyOffer = (idx: number) => setMyOffers(prev => prev.filter((_, i) => i !== idx));

  const updateMyCoverage = (idx: number, c: "full" | "first-half" | "second-half") => {
    setMyOffers(prev => prev.map((s, i) => i === idx ? { ...s, coverage: c } : s));
  };

  const addTheirShift = (s: TradeShift) => {
    setTheirShifts(prev => [...prev, { ...s, coverage: "full" }]);
    setShowTheirPicker(false);
  };

  const updateTheirCoverage = (idx: number, c: "full" | "first-half" | "second-half") => {
    const current = initTheirShifts;
    const updated = current.map((s, i) => i === idx ? { ...s, coverage: c } : s);
    setTheirShifts(updated);
  };

  // Find other staff shifts for "their side" picker
  const targetOtherShifts: TradeShift[] = [];
  if (targetShift?.staffId) {
    for (let day = 1; day <= 31; day++) {
      for (const st of shiftTypes) {
        const assignments = schedule[`${day}-${st}`] || [];
        const theirs = assignments.find(a => a.staffId === targetShift.staffId);
        if (theirs && !(day === targetShift.day && st === targetShift.shift) && !initTheirShifts.some(s => s.day === day && s.shift === st)) {
          targetOtherShifts.push({ day, shift: st, staffId: theirs.staffId, staffName: theirs.staffName, role: theirs.role as Role, coverage: "full" });
        }
      }
    }
  }

  // When no target, build all non-self shifts for browsing
  const allOtherShifts: TradeShift[] = [];
  if (!targetShift) {
    for (let day = 1; day <= 31; day++) {
      for (const st of shiftTypes) {
        const assignments = schedule[`${day}-${st}`] || [];
        for (const a of assignments) {
          if (a.staffId !== SELF_ID && !initTheirShifts.some(s => s.day === day && s.shift === st && s.staffId === a.staffId)) {
            allOtherShifts.push({ day, shift: st, staffId: a.staffId, staffName: a.staffName, role: a.role as Role, coverage: "full" });
          }
        }
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[580px] p-0 overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="bg-sidebar px-5 py-4">
          <DialogHeader>
            <DialogTitle className="text-sidebar-primary-foreground flex items-center gap-2">
              <Repeat2 className="w-5 h-5 text-sidebar-primary" />
              Propose Trade
            </DialogTitle>
            <DialogDescription className="text-sidebar-foreground/60 text-xs">
              Trade one or more shifts — full or partial coverage
            </DialogDescription>
          </DialogHeader>
        </div>

        <AnimatePresence mode="wait">
          {sent ? (
            <motion.div key="sent" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center justify-center py-12 px-6 gap-3">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.1 }} className="w-14 h-14 rounded-full bg-status-covered/15 flex items-center justify-center">
                <Check className="w-7 h-7 text-status-covered" />
              </motion.div>
              <p className="text-sm font-semibold">Trade Proposal Sent!</p>
              <p className="text-xs text-muted-foreground text-center">
                {isMulti && <><Layers className="w-3 h-3 inline mr-1" />Multi-shift trade · </>}
                {hasPartial && "Includes partial coverage · "}
                Once accepted → admin approval.
              </p>
            </motion.div>
          ) : (
            <motion.div key="form" className="px-5 py-4 space-y-4">
              {/* Trade type badges */}
              <div className="flex items-center gap-2">
                {isMulti && (
                  <Badge variant="secondary" className="text-[10px] gap-1">
                    <Layers className="w-3 h-3" />
                    {myOffers.length}-for-{initTheirShifts.length} Trade
                  </Badge>
                )}
                {hasPartial && (
                  <Badge variant="outline" className="text-[10px] gap-1 border-shift-mid/40 text-shift-mid">
                    Partial Coverage
                  </Badge>
                )}
                {isOneSided && !isMulti && (
                  <Badge variant="outline" className="text-[10px]">One-sided request</Badge>
                )}
              </div>

              {/* Stacked on mobile, side-by-side on desktop */}
              <div className="grid grid-cols-1 sm:grid-cols-[1fr,auto,1fr] gap-3 items-start">
                {/* YOUR SIDE */}
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">You Give</p>
                  {myOffers.map((s, i) => (
                    <ShiftCard key={`${s.day}-${s.shift}`} shift={s} onRemove={() => removeMyOffer(i)} onCoverageChange={(c) => updateMyCoverage(i, c)} />
                  ))}
                  {myOffers.length < 4 && (
                    showMyPicker ? (
                      <ShiftPicker
                        schedule={schedule}
                        onSelect={addMyOffer}
                        onClose={() => setShowMyPicker(false)}
                        excludeDays={myOffers.map(s => s.day)}
                      />
                    ) : (
                      <AddShiftButton onClick={() => setShowMyPicker(true)} label={myOffers.length === 0 ? "Add your shift" : "Add another"} />
                    )
                  )}
                </div>

                {/* Swap icon — horizontal on mobile, vertical on desktop */}
                <div className="flex sm:flex-col items-center justify-center py-1 sm:pt-8">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-muted flex items-center justify-center">
                    <ArrowLeftRight className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
                  </div>
                </div>

                {/* THEIR SIDE */}
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">You Get</p>
                  {initTheirShifts.map((s, i) => (
                    <ShiftCard key={`${s.day}-${s.shift}-${s.staffId}`} shift={s} onCoverageChange={(c) => updateTheirCoverage(i, c)} onRemove={() => setTheirShifts(prev => prev.filter((_, j) => j !== i))} />
                  ))}
                  {initTheirShifts.length < 4 && (targetOtherShifts.length > 0 || allOtherShifts.length > 0) && (
                    showTheirPicker ? (
                      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="border border-border rounded-xl bg-card p-2.5 space-y-2 max-h-[180px] overflow-y-auto">
                        <div className="flex items-center justify-between">
                          <p className="text-[10px] font-semibold text-muted-foreground">{targetShift ? `${targetName}'s shifts` : "Pick a shift"}</p>
                          <button onClick={() => setShowTheirPicker(false)}><X className="w-3 h-3 text-muted-foreground" /></button>
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {(targetShift ? targetOtherShifts : allOtherShifts).slice(0, 12).map(s => {
                            const SIcon = shiftIcons[s.shift];
                            return (
                              <button key={`${s.day}-${s.shift}-${s.staffId}`} onClick={() => addTheirShift(s)} className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-border hover:border-primary/40 hover:bg-primary/5 transition-all text-left min-h-[44px]">
                                <div className={cn("w-4 h-4 rounded flex items-center justify-center", shiftColorMap[s.shift])}><SIcon className="w-2.5 h-2.5" /></div>
                                <div>
                                  <p className="text-[10px] font-medium">Mar {s.day}</p>
                                  <p className="text-[8px] text-muted-foreground">{!targetShift ? s.staffName.split(" ").slice(-1)[0] + " · " : ""}{s.shift}</p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    ) : (
                      <AddShiftButton onClick={() => setShowTheirPicker(true)} label={initTheirShifts.length === 0 ? "Pick a shift to request" : "Request another"} />
                    )
                  )}
                  {initTheirShifts.length === 0 && allOtherShifts.length === 0 && !targetShift && !showTheirPicker && (
                    <AddShiftButton onClick={() => setShowTheirPicker(true)} label="Pick a shift to request" />
                  )}
                </div>
              </div>

              {/* Info text */}
              {isOneSided && !showMyPicker && (
                <div className="text-xs text-muted-foreground text-center bg-muted/50 rounded-lg p-2">
                  <span className="font-medium">One-sided: </span>
                  Asking without offering. They can counter.
                </div>
              )}
              {hasPartial && (
                <div className="text-xs text-muted-foreground text-center bg-shift-mid/5 border border-shift-mid/20 rounded-lg p-2">
                  <span className="font-medium">Partial coverage: </span>
                  One or more shifts are split. Both halves must be covered for admin approval.
                </div>
              )}

              {/* Note */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Add a note (optional)</label>
                <Textarea
                  placeholder={targetName ? `Hey ${targetName}, any chance we could swap? I have a conflict...` : "Add context for your trade request..."}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="min-h-[50px] text-sm resize-none"
                />
              </div>

              {/* Actions */}
              <div className="space-y-2 pt-1">
                <Button onClick={handleSend} className="w-full gap-2 min-h-[44px]" disabled={createSwap.isPending}>
                  <Send className="w-4 h-4" />
                  {createSwap.isPending ? "Sending…" : "Propose Trade"}
                </Button>
                <p className="text-[10px] text-muted-foreground text-center">
                  {isMulti ? "Package deal — all or nothing" : "Both agree → admin approves"}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
};

export default TradeProposalDialog;
