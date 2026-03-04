import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ChevronLeft, ChevronRight, DollarSign, TrendingUp, HandHelping, UserPlus, Check, X, Bell, Clock, ShieldCheck, ShieldX, Hourglass } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useViewRole } from "@/components/AppLayout";
import { useToast } from "@/hooks/use-toast";

const shiftTypes = ["Morning", "Mid", "Evening"];
const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type Assignment = { name: string; role: string };
type PendingClaim = {
  id: string;
  provider: Assignment;
  shift: string;
  day: number;
  timestamp: Date;
  status: "pending" | "approved" | "rejected";
};
type AdminNotification = {
  id: string;
  type: "claimed" | "unclaimed" | "pending" | "approved" | "rejected";
  provider: string;
  shift: string;
  day: number;
  timestamp: Date;
  read: boolean;
};
const staffPool = [
  { name: "Dr. Chen", role: "MD" },
  { name: "Dr. Adams", role: "MD" },
  { name: "PA Torres", role: "PA" },
  { name: "PA White", role: "PA" },
  { name: "MA Park", role: "MA" },
  { name: "MA Kim", role: "MA" },
  { name: "R. Green", role: "Front Desk" },
  { name: "T. Harris", role: "Front Desk" },
];

function buildInitialSchedule() {
  const schedule: Record<string, Assignment[]> = {};
  const days = Array.from({ length: 7 }, (_, i) => i + 1);
  days.forEach((day) => {
    shiftTypes.forEach((shift) => {
      const key = `${day}-${shift}`;
      const required = shift === "Mid" ? 2 : 3;
      const start = (day + shiftTypes.indexOf(shift)) % staffPool.length;
      const isGap =
        (day === 3 && shift === "Evening") ||
        (day === 5 && shift === "Morning") ||
        (day === 7 && shift === "Mid") ||
        (day === 2 && shift === "Evening") ||
        (day === 6 && shift === "Evening");
      const count = isGap ? Math.max(0, required - (day % 2 === 0 ? 2 : 1)) : required;
      schedule[key] = Array.from({ length: count }, (_, i) => staffPool[(start + i) % staffPool.length]);
    });
  });
  return schedule;
}

const roleColor: Record<string, string> = {
  MD: "text-role-md bg-role-md/10",
  PA: "text-role-pa bg-role-pa/10",
  MA: "text-role-ma bg-role-ma/10",
  "Front Desk": "text-role-frontdesk bg-role-frontdesk/10",
};

const shiftPremiums: Record<string, number> = { Evening: 15, Weekend: 25, Holiday: 50 };
const globalPremium = 0;

function getShiftPremium(shift: string, dayOfMonth: number): number {
  let premium = shiftPremiums[shift] || 0;
  const dayOfWeek = dayOfMonth % 7;
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    premium = Math.max(premium, shiftPremiums["Weekend"] || 0);
  }
  return premium + globalPremium;
}

const PROVIDER_SELF = { name: "Dr. Sarah Chen", role: "MD" };

const PremiumBadge = ({ premium }: { premium: number }) => (
  <TooltipProvider delayDuration={200}>
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold animate-pulse cursor-default">
          <DollarSign className="w-2.5 h-2.5" />
          +{premium}%
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" className="text-xs">
        <p className="font-semibold">Rate Premium Active</p>
        <p className="text-muted-foreground">+{premium}% above base hourly rate</p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

const Schedule = () => {
  const { role } = useViewRole();
  const { toast } = useToast();
  const isAdmin = role === "admin";

  const [schedule, setSchedule] = useState<Record<string, Assignment[]>>(buildInitialSchedule);
  const [selectedCell, setSelectedCell] = useState<{ day: number; shift: string } | null>(null);
  const [assignStaff, setAssignStaff] = useState("");

  const [adminNotifications, setAdminNotifications] = useState<AdminNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const unreadCount = adminNotifications.filter((n) => !n.read).length;

  const [pendingClaims, setPendingClaims] = useState<PendingClaim[]>([]);

  const addNotification = (type: "claimed" | "unclaimed" | "pending" | "approved" | "rejected", provider: string, shift: string, day: number) => {
    setAdminNotifications((prev) => [
      { id: `${Date.now()}`, type, provider, shift, day, timestamp: new Date(), read: false },
      ...prev,
    ]);
  };

  const markAllRead = () => {
    setAdminNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleApproveClaim = (claim: PendingClaim) => {
    const key = `${claim.day}-${claim.shift}`;
    setSchedule((prev) => ({
      ...prev,
      [key]: [...(prev[key] || []), claim.provider],
    }));
    setPendingClaims((prev) => prev.map((c) => c.id === claim.id ? { ...c, status: "approved" as const } : c));
    addNotification("approved", claim.provider.name, claim.shift, claim.day);
    toast({
      title: "Claim Approved",
      description: `${claim.provider.name} has been assigned to ${claim.shift} on Mar ${claim.day}.`,
    });
  };

  const handleRejectClaim = (claim: PendingClaim) => {
    setPendingClaims((prev) => prev.map((c) => c.id === claim.id ? { ...c, status: "rejected" as const } : c));
    addNotification("rejected", claim.provider.name, claim.shift, claim.day);
    toast({
      title: "Claim Rejected",
      description: `${claim.provider.name}'s request for ${claim.shift} on Mar ${claim.day} was rejected.`,
    });
  };

  const getRequired = (shift: string) => (shift === "Mid" ? 2 : 3);

  const getPendingForCell = (day: number, shift: string) =>
    pendingClaims.filter((c) => c.day === day && c.shift === shift && c.status === "pending");

  const handleCellClick = (day: number, shift: string) => {
    const key = `${day}-${shift}`;
    const assignments = schedule[key] || [];
    if (assignments.length < getRequired(shift)) {
      setSelectedCell({ day, shift });
      setAssignStaff("");
    }
  };

  const [confirmingClaim, setConfirmingClaim] = useState(false);

  const handleProviderClaim = () => {
    if (!selectedCell) return;
    setConfirmingClaim(true);
  };

  const handleConfirmClaim = () => {
    if (!selectedCell) return;
    const claimedShift = { ...selectedCell };

    const newClaim: PendingClaim = {
      id: `${Date.now()}`,
      provider: PROVIDER_SELF,
      shift: claimedShift.shift,
      day: claimedShift.day,
      timestamp: new Date(),
      status: "pending",
    };

    setPendingClaims((prev) => [...prev, newClaim]);
    addNotification("pending", PROVIDER_SELF.name, claimedShift.shift, claimedShift.day);

    toast({
      title: "Claim Submitted",
      description: `Your request for the ${claimedShift.shift} shift on Mar ${claimedShift.day} is pending admin approval.`,
      action: (
        <Button
          variant="outline"
          size="sm"
          className="gap-1 shrink-0"
          onClick={() => {
            setPendingClaims((prev) => prev.filter((c) => c.id !== newClaim.id));
            addNotification("unclaimed", PROVIDER_SELF.name, claimedShift.shift, claimedShift.day);
            toast({
              title: "Claim Withdrawn",
              description: `Withdrew request for ${claimedShift.shift} on Mar ${claimedShift.day}.`,
            });
          }}
        >
          <X className="w-3 h-3" /> Withdraw
        </Button>
      ),
    });

    setConfirmingClaim(false);
    setSelectedCell(null);
  };

  const handleAdminAssign = () => {
    if (!selectedCell || !assignStaff) return;
    const person = staffPool.find((s) => s.name === assignStaff);
    if (!person) return;
    const key = `${selectedCell.day}-${selectedCell.shift}`;
    setSchedule((prev) => ({
      ...prev,
      [key]: [...(prev[key] || []), person],
    }));
    toast({
      title: "Staff Assigned",
      description: `${person.name} assigned to ${selectedCell.shift} on Mar ${selectedCell.day}.`,
    });
    setSelectedCell(null);
  };

  // Compute open shifts with premiums for banner
  const openWithPremium: { day: number; shift: string; premium: number }[] = [];
  Array.from({ length: 7 }, (_, i) => i + 1).forEach((day) => {
    shiftTypes.forEach((shift) => {
      const key = `${day}-${shift}`;
      const assignments = schedule[key] || [];
      if (assignments.length < getRequired(shift)) {
        const premium = getShiftPremium(shift, day);
        if (premium > 0) openWithPremium.push({ day, shift, premium });
      }
    });
  });

  // For admin assign dialog: filter out already-assigned staff
  const getAvailableStaff = () => {
    if (!selectedCell) return staffPool;
    const key = `${selectedCell.day}-${selectedCell.shift}`;
    const assigned = schedule[key] || [];
    const assignedNames = new Set(assigned.map((a) => a.name));
    return staffPool.filter((s) => !assignedNames.has(s.name));
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            {isAdmin ? "Schedule" : "My Schedule"}
          </h1>
          <p className="text-muted-foreground mt-1">
            March 2026 — {isAdmin ? "Draft" : "Click open shifts to pick them up"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 border border-border rounded-lg">
            <Button variant="ghost" size="icon" className="h-9 w-9">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm font-medium px-2">March 2026</span>
            <Button variant="ghost" size="icon" className="h-9 w-9">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          {isAdmin && (
            <>
              <div className="relative">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 relative"
                  onClick={() => { setShowNotifications(!showNotifications); if (!showNotifications) markAllRead(); }}
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </Button>
                <AnimatePresence>
                  {showNotifications && (
                    <motion.div
                      initial={{ opacity: 0, y: -4, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.95 }}
                      className="absolute right-0 top-11 w-80 z-50 rounded-lg border bg-popover text-popover-foreground shadow-lg"
                    >
                      <div className="flex items-center justify-between p-3 border-b">
                        <p className="text-sm font-semibold">Shift Notifications</p>
                        {adminNotifications.length > 0 && (
                          <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => setAdminNotifications([])}>
                            Clear all
                          </Button>
                        )}
                      </div>
                      <div className="max-h-64 overflow-y-auto">
                        {adminNotifications.length === 0 ? (
                          <div className="p-6 text-center text-sm text-muted-foreground">
                            No notifications yet
                          </div>
                        ) : (
                          adminNotifications.map((n) => {
                            const pendingClaim = n.type === "pending" ? pendingClaims.find(
                              (c) => c.provider.name === n.provider && c.shift === n.shift && c.day === n.day && c.status === "pending"
                            ) : null;
                            return (
                            <div key={n.id} className={cn("flex items-start gap-3 p-3 border-b border-border/50 last:border-0", !n.read && "bg-primary/5")}>
                              <div className={cn(
                                "w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                                n.type === "pending" ? "bg-amber-500/15 text-amber-600" :
                                n.type === "approved" ? "bg-emerald-500/15 text-emerald-600" :
                                n.type === "rejected" ? "bg-destructive/15 text-destructive" :
                                n.type === "claimed" ? "bg-emerald-500/15 text-emerald-600" : "bg-destructive/15 text-destructive"
                              )}>
                                {n.type === "pending" ? <Hourglass className="w-3.5 h-3.5" /> :
                                 n.type === "approved" ? <ShieldCheck className="w-3.5 h-3.5" /> :
                                 n.type === "rejected" ? <ShieldX className="w-3.5 h-3.5" /> :
                                 n.type === "claimed" ? <HandHelping className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium">
                                  {n.provider} {n.type === "pending" ? "requested" : n.type === "approved" ? "approved for" : n.type === "rejected" ? "rejected from" : n.type === "claimed" ? "claimed" : "unclaimed"} a shift
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {n.shift} shift — Mar {n.day}, 2026
                                </p>
                                {pendingClaim && (
                                  <div className="flex gap-1.5 mt-2">
                                    <Button size="sm" className="h-6 text-[11px] gap-1 px-2" onClick={() => handleApproveClaim(pendingClaim)}>
                                      <ShieldCheck className="w-3 h-3" /> Approve
                                    </Button>
                                    <Button size="sm" variant="outline" className="h-6 text-[11px] gap-1 px-2" onClick={() => handleRejectClaim(pendingClaim)}>
                                      <ShieldX className="w-3 h-3" /> Reject
                                    </Button>
                                  </div>
                                )}
                                <p className="text-[10px] text-muted-foreground/70 flex items-center gap-1 mt-0.5">
                                  <Clock className="w-2.5 h-2.5" />
                                  {n.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                              </div>
                            </div>
                          );})
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-2">
                <Sparkles className="w-4 h-4" />
                Regenerate
              </Button>
              <Button>Publish</Button>
            </>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        {Object.entries(roleColor).map(([r, cls]) => (
          <div key={r} className="flex items-center gap-1.5">
            <div className={`w-3 h-3 rounded ${cls}`} />
            <span className="text-muted-foreground">{r}</span>
          </div>
        ))}
        <div className="h-4 w-px bg-border mx-1" />
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold">
            <DollarSign className="w-2.5 h-2.5" />%
          </span>
          <span className="text-muted-foreground">Premium Active</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded border-2 border-dashed border-destructive/50" />
          <span className="text-muted-foreground">Open / Needs Coverage</span>
        </div>
      </div>

      {/* Premium Summary Banner */}
      {openWithPremium.length > 0 && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-amber-500/30 bg-amber-500/5">
            <CardContent className="py-3 px-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-500/15 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">
                    {openWithPremium.length} open shift{openWithPremium.length !== 1 ? "s" : ""} with active premiums
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {isAdmin ? "Assign staff or wait for providers to claim" : "Tap an open shift to pick it up at a premium rate"}
                  </p>
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  {openWithPremium.slice(0, 4).map((s, i) => (
                    <Badge key={i} variant="outline" className="text-[10px] border-amber-500/40 text-amber-600 dark:text-amber-400 whitespace-nowrap">
                      Mar {s.day} {s.shift} +{s.premium}%
                    </Badge>
                  ))}
                  {openWithPremium.length > 4 && (
                    <Badge variant="outline" className="text-[10px] border-amber-500/40 text-amber-600 dark:text-amber-400">
                      +{openWithPremium.length - 4} more
                    </Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Schedule Grid */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <div className="min-w-[1200px]">
            <div className="grid grid-cols-[80px_repeat(7,1fr)] border-b border-border">
              <div className="p-3 text-xs font-medium text-muted-foreground">Shift</div>
              {dayNames.map((d) => (
                <div key={d} className="p-3 text-xs font-medium text-muted-foreground text-center">{d}</div>
              ))}
            </div>

            {shiftTypes.map((shift) => (
              <div key={shift} className="grid grid-cols-[80px_repeat(7,1fr)] border-b border-border/50 last:border-0">
                <div className="p-3 flex items-center">
                  <span className="text-xs font-semibold">{shift}</span>
                </div>
                {Array.from({ length: 7 }, (_, i) => {
                  const day = i + 1;
                  const key = `${day}-${shift}`;
                  const assignments = schedule[key] || [];
                  const required = getRequired(shift);
                  const open = assignments.length < required;
                  const premium = open ? getShiftPremium(shift, day) : 0;
                  const needed = required - assignments.length;

                  return (
                    <div
                      key={i}
                      onClick={() => open && handleCellClick(day, shift)}
                      className={cn(
                        "p-2 border-l border-border/30 min-h-[5rem] transition-colors relative group",
                        open
                          ? premium > 0
                            ? "bg-amber-500/5 hover:bg-amber-500/10 border-l-amber-500/30 cursor-pointer"
                            : "bg-destructive/5 hover:bg-destructive/10 cursor-pointer"
                          : "hover:bg-muted/30"
                      )}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] text-muted-foreground">{day}</span>
                        {open && premium > 0 && <PremiumBadge premium={premium} />}
                      </div>
                      <div className="space-y-1">
                        {assignments.map((a, j) => (
                          <div key={j} className={`text-[11px] font-medium px-1.5 py-0.5 rounded ${roleColor[a.role]}`}>
                            {a.name}
                          </div>
                        ))}
                        {getPendingForCell(day, shift).map((pc) => (
                          <div key={pc.id} className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-dashed border-amber-500/40 flex items-center gap-1">
                            <Hourglass className="w-2.5 h-2.5" />
                            {pc.provider.name}
                          </div>
                        ))}
                        {open && (
                          <div
                            className={cn(
                              "text-[10px] font-medium px-1.5 py-1 rounded border border-dashed text-center transition-all",
                              premium > 0
                                ? "border-amber-500/50 text-amber-600 dark:text-amber-400 bg-amber-500/10 group-hover:bg-amber-500/20"
                                : "border-destructive/40 text-destructive/70 group-hover:bg-destructive/10"
                            )}
                          >
                            <span className="group-hover:hidden">
                              {needed} open{premium > 0 && ` · +${premium}%`}
                            </span>
                            <span className="hidden group-hover:inline-flex items-center gap-1">
                              {isAdmin ? (
                                <><UserPlus className="w-3 h-3 inline" /> Assign</>
                              ) : (
                                <><HandHelping className="w-3 h-3 inline" /> Pick Up</>
                              )}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Warnings */}
      <Card className="border-status-gap/30 bg-status-gap/5">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-destructive">⚠ Schedule Warnings</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-1.5 text-sm">
            <li>• Mar 11 Evening — only 1 of 2 required staff assigned</li>
            <li>• Mar 22 Morning — no MD scheduled</li>
            <li>• PA Torres may exceed max hours (148/140)</li>
          </ul>
        </CardContent>
      </Card>

      {/* Claim / Assign Dialog */}
      <Dialog open={!!selectedCell} onOpenChange={(open) => { if (!open) { setSelectedCell(null); setConfirmingClaim(false); } }}>
        <DialogContent className="sm:max-w-md">
          {selectedCell && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {isAdmin ? (
                    <><UserPlus className="w-5 h-5 text-primary" /> Assign Staff</>
                  ) : (
                    <><HandHelping className="w-5 h-5 text-primary" /> Pick Up Shift</>
                  )}
                </DialogTitle>
                <DialogDescription>
                  {selectedCell.shift} shift — March {selectedCell.day}, 2026
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 pt-2">
                {/* Shift details */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div>
                    <p className="text-sm font-semibold">{selectedCell.shift} Shift</p>
                    <p className="text-xs text-muted-foreground">
                      {selectedCell.shift === "Morning" ? "8:00 AM – 4:00 PM" : selectedCell.shift === "Mid" ? "12:00 PM – 12:00 AM" : "4:00 PM – 12:00 AM"}
                    </p>
                  </div>
                  {(() => {
                    const premium = getShiftPremium(selectedCell.shift, selectedCell.day);
                    return premium > 0 ? (
                      <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-0 gap-1">
                        <DollarSign className="w-3 h-3" />
                        +{premium}% Premium
                      </Badge>
                    ) : null;
                  })()}
                </div>

                {/* Currently assigned */}
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">Currently Assigned</p>
                  <div className="space-y-1.5">
                    {(schedule[`${selectedCell.day}-${selectedCell.shift}`] || []).map((a, i) => (
                      <div key={i} className={`text-sm font-medium px-2 py-1 rounded ${roleColor[a.role]}`}>
                        {a.name} · {a.role}
                      </div>
                    ))}
                    {(schedule[`${selectedCell.day}-${selectedCell.shift}`] || []).length === 0 && (
                      <p className="text-xs text-muted-foreground italic">No one assigned yet</p>
                    )}
                  </div>
                </div>

                {/* Pending Claims (admin view) */}
                {isAdmin && selectedCell && getPendingForCell(selectedCell.day, selectedCell.shift).length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">Pending Requests</p>
                    <div className="space-y-2">
                      {getPendingForCell(selectedCell.day, selectedCell.shift).map((pc) => (
                        <div key={pc.id} className="flex items-center justify-between p-2 rounded-lg border border-amber-500/30 bg-amber-500/5">
                          <div className="flex items-center gap-2">
                            <Hourglass className="w-3.5 h-3.5 text-amber-600" />
                            <div>
                              <p className="text-sm font-medium">{pc.provider.name}</p>
                              <p className="text-[10px] text-muted-foreground">{pc.provider.role} · {pc.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                            </div>
                          </div>
                          <div className="flex gap-1.5">
                            <Button size="sm" className="h-7 text-xs gap-1 px-2" onClick={() => { handleApproveClaim(pc); setSelectedCell(null); }}>
                              <ShieldCheck className="w-3 h-3" /> Approve
                            </Button>
                            <Button size="sm" variant="outline" className="h-7 text-xs gap-1 px-2" onClick={() => { handleRejectClaim(pc); setSelectedCell(null); }}>
                              <ShieldX className="w-3 h-3" /> Reject
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action */}
                {isAdmin ? (
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1.5">Select Staff Member</p>
                      <Select value={assignStaff} onValueChange={setAssignStaff}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose staff to assign..." />
                        </SelectTrigger>
                        <SelectContent>
                          {getAvailableStaff().map((s) => (
                            <SelectItem key={s.name} value={s.name}>
                              <span className="flex items-center gap-2">
                                {s.name}
                                <Badge variant="outline" className="text-[10px] ml-1">{s.role}</Badge>
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setSelectedCell(null)}>Cancel</Button>
                      <Button onClick={handleAdminAssign} disabled={!assignStaff} className="gap-1.5">
                        <Check className="w-4 h-4" />
                        Assign
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {!confirmingClaim ? (
                      <>
                        <div className="p-3 rounded-lg border border-primary/30 bg-primary/5">
                          <p className="text-sm">
                            You'll submit a request as <span className="font-semibold">{PROVIDER_SELF.name}</span> ({PROVIDER_SELF.role}). An admin must approve before you're assigned.
                          </p>
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" onClick={() => setSelectedCell(null)}>Cancel</Button>
                          <Button onClick={handleProviderClaim} className="gap-1.5">
                            <HandHelping className="w-4 h-4" />
                            Request Shift
                          </Button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="p-3 rounded-lg border border-amber-500/40 bg-amber-500/10">
                          <p className="text-sm font-semibold mb-1">Submit this request?</p>
                          <p className="text-xs text-muted-foreground">
                            Your claim for the <strong>{selectedCell.shift}</strong> shift on <strong>Mar {selectedCell.day}</strong> will be sent to an admin for approval. You can withdraw it afterwards.
                          </p>
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" onClick={() => setConfirmingClaim(false)}>Go Back</Button>
                          <Button onClick={handleConfirmClaim} className="gap-1.5">
                            <Check className="w-4 h-4" />
                            Submit Request
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default Schedule;
