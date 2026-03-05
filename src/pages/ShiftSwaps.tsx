import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeftRight, ArrowRight, Check, X, MessageSquare, Clock,
  ShieldCheck, Send, Plus, User, ChevronDown, ChevronUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useViewRole } from "@/components/AppLayout";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { swapRequests, type SwapRequest, type SwapStatus } from "@/lib/mockData";

const SELF_ID = "1";

const statusConfig: Record<SwapStatus, { label: string; color: string; icon: typeof Clock }> = {
  proposed:      { label: "Open Proposal",    color: "bg-shift-morning/15 text-shift-morning", icon: Send },
  countered:     { label: "Counter Offered",  color: "bg-shift-mid/15 text-shift-mid",         icon: MessageSquare },
  agreed:        { label: "Agreed",           color: "bg-status-covered/15 text-status-covered", icon: Check },
  pending_admin: { label: "Awaiting Admin",   color: "bg-shift-evening/15 text-shift-evening", icon: ShieldCheck },
  approved:      { label: "Approved",         color: "bg-status-covered/15 text-status-covered", icon: Check },
  denied:        { label: "Denied",           color: "bg-destructive/15 text-destructive",     icon: X },
};

const SwapCard = ({ swap, isAdmin, onAction }: {
  swap: SwapRequest;
  isAdmin: boolean;
  onAction: (id: number, action: string) => void;
}) => {
  const [expanded, setExpanded] = useState(false);
  const status = statusConfig[swap.status];
  const StatusIcon = status.icon;
  const isSelf = swap.proposerId === SELF_ID || swap.recipientId === SELF_ID;
  const isRecipient = swap.recipientId === SELF_ID;
  const isOneSided = !swap.requesting && !swap.counterOffer;

  return (
    <Card className={cn("transition-all", isSelf && !isAdmin && "ring-1 ring-primary/20")}>
      <CardContent className="p-0">
        {/* Main row */}
        <div
          className="flex items-start gap-3 p-4 cursor-pointer"
          onClick={() => setExpanded(!expanded)}
        >
          {/* Icon */}
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
            <ArrowLeftRight className="w-4 h-4 text-muted-foreground" />
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm">{swap.proposerName}</span>
              {isOneSided ? (
                <Badge variant="outline" className="text-[10px]">Open trade</Badge>
              ) : (
                <>
                  <ArrowRight className="w-3 h-3 text-muted-foreground" />
                  <span className="font-semibold text-sm">{swap.recipientName || "Anyone"}</span>
                </>
              )}
            </div>

            {/* Shift details */}
            <div className="flex items-center gap-2 mt-1.5 text-xs">
              <div className="px-2 py-1 rounded bg-muted">
                <span className="text-muted-foreground">Giving: </span>
                <span className="font-medium">{swap.offering.date} · {swap.offering.shift}</span>
              </div>
              {swap.requesting && (
                <>
                  <ArrowLeftRight className="w-3 h-3 text-muted-foreground" />
                  <div className="px-2 py-1 rounded bg-muted">
                    <span className="text-muted-foreground">Wants: </span>
                    <span className="font-medium">{swap.requesting.date} · {swap.requesting.shift}</span>
                  </div>
                </>
              )}
            </div>

            <p className="text-xs text-muted-foreground mt-1.5">"{swap.reason}" · {swap.createdAt}</p>
          </div>

          {/* Status + expand */}
          <div className="flex items-center gap-2 shrink-0">
            <Badge className={cn("text-[10px] border-0 gap-1", status.color)}>
              <StatusIcon className="w-3 h-3" />
              {status.label}
            </Badge>
            {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
          </div>
        </div>

        {/* Expanded actions */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-4 pt-0 border-t border-border/50">
                {/* Counter offer display */}
                {swap.status === "countered" && swap.counterOffer && (
                  <div className="mt-3 p-3 rounded-lg bg-shift-mid/5 border border-shift-mid/20">
                    <p className="text-xs font-semibold text-shift-mid flex items-center gap-1.5">
                      <MessageSquare className="w-3 h-3" />
                      Counter from {swap.recipientName}
                    </p>
                    <p className="text-sm mt-1">
                      "I can't do {swap.offering.date}, but I'll take your {swap.counterOffer.date} · {swap.counterOffer.shift} instead"
                    </p>
                  </div>
                )}

                {/* Timeline */}
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
                    Proposed {swap.createdAt}
                  </div>
                  {swap.status === "countered" && (
                    <div className="flex items-center gap-2 text-xs text-shift-mid">
                      <div className="w-1.5 h-1.5 rounded-full bg-shift-mid" />
                      Counter offered
                    </div>
                  )}
                  {swap.agreedAt && (
                    <div className="flex items-center gap-2 text-xs text-status-covered">
                      <div className="w-1.5 h-1.5 rounded-full bg-status-covered" />
                      Both parties agreed {swap.agreedAt}
                    </div>
                  )}
                  {swap.status === "approved" && (
                    <div className="flex items-center gap-2 text-xs text-status-covered">
                      <div className="w-1.5 h-1.5 rounded-full bg-status-covered" />
                      Admin approved
                    </div>
                  )}
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-2 mt-3 flex-wrap">
                  {/* Admin actions: only on pending_admin */}
                  {isAdmin && swap.status === "pending_admin" && (
                    <>
                      <Button size="sm" variant="outline" className="gap-1 text-destructive hover:text-destructive text-xs" onClick={() => onAction(swap.id, "deny")}>
                        <X className="w-3 h-3" />Deny
                      </Button>
                      <Button size="sm" className="gap-1 text-xs" onClick={() => onAction(swap.id, "approve")}>
                        <Check className="w-3 h-3" />Approve Swap
                      </Button>
                    </>
                  )}

                  {/* Provider actions */}
                  {!isAdmin && (
                    <>
                      {/* Recipient can accept or counter a proposal */}
                      {swap.status === "proposed" && !isRecipient && isSelf && (
                        <p className="text-xs text-muted-foreground">Waiting for a response…</p>
                      )}
                      {swap.status === "proposed" && (isRecipient || !swap.recipientId) && !isSelf && (
                        <>
                          <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={() => onAction(swap.id, "counter")}>
                            <MessageSquare className="w-3 h-3" />Counter Offer
                          </Button>
                          <Button size="sm" className="gap-1 text-xs" onClick={() => onAction(swap.id, "accept")}>
                            <Check className="w-3 h-3" />Accept Trade
                          </Button>
                        </>
                      )}
                      {/* Open proposals anyone can claim */}
                      {swap.status === "proposed" && !swap.recipientId && !isSelf && (
                        <Button size="sm" className="gap-1 text-xs" onClick={() => onAction(swap.id, "claim")}>
                          <User className="w-3 h-3" />Claim This Shift
                        </Button>
                      )}
                      {/* Proposer can accept or reject counter */}
                      {swap.status === "countered" && swap.proposerId === SELF_ID && (
                        <>
                          <Button size="sm" variant="outline" className="gap-1 text-destructive hover:text-destructive text-xs" onClick={() => onAction(swap.id, "reject_counter")}>
                            <X className="w-3 h-3" />Decline Counter
                          </Button>
                          <Button size="sm" className="gap-1 text-xs" onClick={() => onAction(swap.id, "accept_counter")}>
                            <Check className="w-3 h-3" />Accept Counter
                          </Button>
                        </>
                      )}
                      {swap.status === "pending_admin" && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                          <ShieldCheck className="w-3 h-3" />Awaiting admin approval
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
};

const ShiftSwaps = () => {
  const { role } = useViewRole();
  const isAdmin = role === "admin";
  const { toast } = useToast();
  const [swaps, setSwaps] = useState(swapRequests);

  const handleAction = (id: number, action: string) => {
    setSwaps((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        switch (action) {
          case "approve":
            toast({ title: "Swap Approved", description: `${s.proposerName} ↔ ${s.recipientName} swap approved.` });
            return { ...s, status: "approved" as const };
          case "deny":
            toast({ title: "Swap Denied", description: `Swap request denied.` });
            return { ...s, status: "denied" as const };
          case "accept":
            toast({ title: "Trade Accepted", description: "Sent to admin for final approval." });
            return { ...s, status: "pending_admin" as const, recipientId: SELF_ID, recipientName: "Dr. Sarah Chen", recipientRole: "MD" as const, agreedAt: "Just now" };
          case "accept_counter":
            toast({ title: "Counter Accepted", description: "Sent to admin for final approval." });
            return { ...s, status: "pending_admin" as const, agreedAt: "Just now" };
          case "counter":
            toast({ title: "Counter Offer Sent" });
            return { ...s, status: "countered" as const, recipientId: SELF_ID, recipientName: "Dr. Sarah Chen", recipientRole: "MD" as const, counterOffer: { date: "Mar 20", shift: "Morning" } };
          case "reject_counter":
            toast({ title: "Counter Declined", description: "Trade reverted to open proposal." });
            return { ...s, status: "proposed" as const, counterOffer: undefined, recipientId: undefined, recipientName: undefined, recipientRole: undefined };
          case "claim":
            toast({ title: "Shift Claimed", description: "Sent to admin for approval." });
            return { ...s, status: "pending_admin" as const, recipientId: SELF_ID, recipientName: "Dr. Sarah Chen", recipientRole: "MD" as const, agreedAt: "Just now" };
          default:
            return s;
        }
      })
    );
  };

  const activeSwaps = swaps.filter((s) => !["approved", "denied"].includes(s.status));
  const completedSwaps = swaps.filter((s) => ["approved", "denied"].includes(s.status));

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Shift Swaps</h1>
          <p className="text-muted-foreground mt-1">
            {isAdmin ? "Review and approve agreed swaps" : "Propose, negotiate, and trade shifts"}
          </p>
        </div>
        {!isAdmin && (
          <Button className="gap-2">
            <Plus className="w-4 h-4" />Propose Trade
          </Button>
        )}
      </div>

      {/* Workflow explainer for providers */}
      {!isAdmin && (
        <div className="flex items-center gap-6 text-xs text-muted-foreground p-3 rounded-lg bg-muted/50 border border-border">
          <div className="flex items-center gap-1.5"><div className="w-5 h-5 rounded-full bg-shift-morning/15 flex items-center justify-center"><Send className="w-2.5 h-2.5 text-shift-morning" /></div>Propose</div>
          <ArrowRight className="w-3 h-3" />
          <div className="flex items-center gap-1.5"><div className="w-5 h-5 rounded-full bg-shift-mid/15 flex items-center justify-center"><MessageSquare className="w-2.5 h-2.5 text-shift-mid" /></div>Negotiate</div>
          <ArrowRight className="w-3 h-3" />
          <div className="flex items-center gap-1.5"><div className="w-5 h-5 rounded-full bg-status-covered/15 flex items-center justify-center"><Check className="w-2.5 h-2.5 text-status-covered" /></div>Agree</div>
          <ArrowRight className="w-3 h-3" />
          <div className="flex items-center gap-1.5"><div className="w-5 h-5 rounded-full bg-shift-evening/15 flex items-center justify-center"><ShieldCheck className="w-2.5 h-2.5 text-shift-evening" /></div>Admin Approves</div>
        </div>
      )}

      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active" className="gap-1.5">
            Active
            {activeSwaps.length > 0 && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{activeSwaps.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="completed" className="gap-1.5">
            Completed
            {completedSwaps.length > 0 && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">{completedSwaps.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-3 mt-4">
          {activeSwaps.length === 0 ? (
            <Card><CardContent className="p-8 text-center text-muted-foreground text-sm">No active swap requests</CardContent></Card>
          ) : (
            activeSwaps.map((swap) => (
              <SwapCard key={swap.id} swap={swap} isAdmin={isAdmin} onAction={handleAction} />
            ))
          )}
        </TabsContent>

        <TabsContent value="completed" className="space-y-3 mt-4">
          {completedSwaps.length === 0 ? (
            <Card><CardContent className="p-8 text-center text-muted-foreground text-sm">No completed swaps yet</CardContent></Card>
          ) : (
            completedSwaps.map((swap) => (
              <SwapCard key={swap.id} swap={swap} isAdmin={isAdmin} onAction={handleAction} />
            ))
          )}
        </TabsContent>
      </Tabs>
    </motion.div>
  );
};

export default ShiftSwaps;
