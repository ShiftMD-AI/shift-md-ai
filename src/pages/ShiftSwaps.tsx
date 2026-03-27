import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeftRight, ArrowRight, Check, X, MessageSquare, Clock,
  ShieldCheck, Send, Plus, User, ChevronDown, ChevronUp, Package,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useViewRole } from "@/components/AppLayout";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { tradingBlock, buildMockSchedule, type SwapRequest, type SwapStatus } from "@/lib/mockData";
import { useShiftSwaps, useUpdateSwapStatus } from "@/hooks/useShiftSwaps";
import TradingBlockCard from "@/components/TradingBlockCard";
import TradeProposalDialog from "@/components/TradeProposalDialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { SELF_ID } from "@/lib/constants";

const mockSchedule = buildMockSchedule();

const statusConfig: Record<SwapStatus, { label: string; shortLabel: string; color: string; icon: typeof Clock }> = {
  proposed:      { label: "Open Proposal",    shortLabel: "Open",     color: "bg-shift-morning/15 text-shift-morning", icon: Send },
  countered:     { label: "Counter Offered",  shortLabel: "Counter",  color: "bg-shift-mid/15 text-shift-mid",         icon: MessageSquare },
  agreed:        { label: "Agreed",           shortLabel: "Agreed",   color: "bg-status-covered/15 text-status-covered", icon: Check },
  pending_admin: { label: "Awaiting Admin",   shortLabel: "Pending",  color: "bg-shift-evening/15 text-shift-evening", icon: ShieldCheck },
  approved:      { label: "Approved",         shortLabel: "Approved", color: "bg-status-covered/15 text-status-covered", icon: Check },
  denied:        { label: "Denied",           shortLabel: "Denied",   color: "bg-destructive/15 text-destructive",     icon: X },
};

// ── Admin Pending Card — clean, action-forward on mobile ──
const AdminPendingCard = ({ swap, onAction }: {
  swap: SwapRequest;
  onAction: (id: number, action: string) => void;
}) => (
  <Card>
    <CardContent className="p-4 space-y-3">
      {/* Who's swapping */}
      <div className="flex items-center gap-2 text-sm">
        <span className="font-semibold">{swap.proposerName}</span>
        <ArrowLeftRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <span className="font-semibold">{swap.recipientName || "Anyone"}</span>
      </div>

      {/* What shifts — one clean line each */}
      <div className="space-y-1 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground w-12">Gives</span>
          <span className="font-medium">{swap.offering.date} · {swap.offering.shift}</span>
        </div>
        {swap.requesting && (
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground w-12">Gets</span>
            <span className="font-medium">{swap.requesting.date} · {swap.requesting.shift}</span>
          </div>
        )}
      </div>

      {/* Reason — single line */}
      {swap.reason && (
        <p className="text-xs text-muted-foreground truncate">"{swap.reason}"</p>
      )}

      {/* Approve / Deny — always visible, full-width on mobile */}
      <div className="flex gap-2 pt-1">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 gap-1.5 text-destructive hover:text-destructive min-h-[44px]"
          onClick={() => onAction(swap.id, "deny")}
        >
          <X className="w-4 h-4" />
          Deny
        </Button>
        <Button
          size="sm"
          className="flex-1 gap-1.5 bg-secondary text-secondary-foreground hover:bg-secondary/90 min-h-[44px]"
          onClick={() => onAction(swap.id, "approve")}
        >
          <Check className="w-4 h-4" />
          Approve
        </Button>
      </div>
    </CardContent>
  </Card>
);

// ── Completed Swap Card — minimal, read-only ──
const CompletedSwapCard = ({ swap }: { swap: SwapRequest }) => {
  const status = statusConfig[swap.status];
  const StatusIcon = status.icon;

  return (
    <Card className="opacity-80">
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="font-medium truncate">{swap.proposerName}</span>
            <ArrowLeftRight className="w-3 h-3 text-muted-foreground shrink-0" />
            <span className="font-medium truncate">{swap.recipientName || "Anyone"}</span>
          </div>
          <Badge className={cn("text-[10px] border-0 gap-1 shrink-0", status.color)}>
            <StatusIcon className="w-3 h-3" />
            {status.shortLabel}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground mt-1.5">
          {swap.offering.date} · {swap.offering.shift}
          {swap.requesting && ` → ${swap.requesting.date} · ${swap.requesting.shift}`}
        </p>
      </CardContent>
    </Card>
  );
};

// ── Provider Swap Card — expandable with actions ──
const ProviderSwapCard = ({ swap, onAction }: {
  swap: SwapRequest;
  onAction: (id: number, action: string) => void;
}) => {
  const [expanded, setExpanded] = useState(false);
  const isMobile = useIsMobile();
  const status = statusConfig[swap.status];
  const StatusIcon = status.icon;
  const isSelf = swap.proposerId === SELF_ID || swap.recipientId === SELF_ID;
  const isRecipient = swap.recipientId === SELF_ID;

  return (
    <Card className={cn("transition-all", isSelf && "ring-1 ring-primary/20")}>
      <CardContent className="p-0">
        <div
          className="p-4 cursor-pointer active:bg-muted/30 transition-colors"
          onClick={() => setExpanded(!expanded)}
        >
          {/* Names + status */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-sm truncate">{swap.proposerName}</span>
              <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
              <span className="font-semibold text-sm truncate">{swap.recipientName || "Anyone"}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Badge className={cn("text-[10px] border-0 gap-1", status.color)}>
                <StatusIcon className="w-3 h-3" />
                {isMobile ? status.shortLabel : status.label}
              </Badge>
              {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
            </div>
          </div>

          {/* Shift details */}
          <p className="text-xs text-muted-foreground mt-1.5">
            {swap.offering.date} · {swap.offering.shift}
            {swap.requesting && ` → ${swap.requesting.date} · ${swap.requesting.shift}`}
          </p>
        </div>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-4 pt-0 border-t border-border/50 space-y-3">
                {/* Reason */}
                {swap.reason && (
                  <p className="text-xs text-muted-foreground mt-3">"{swap.reason}" · {swap.createdAt}</p>
                )}

                {/* Counter offer */}
                {swap.status === "countered" && swap.counterOffer && (
                  <div className="p-2.5 rounded-lg bg-shift-mid/5 border border-shift-mid/20">
                    <p className="text-xs font-medium text-shift-mid flex items-center gap-1.5">
                      <MessageSquare className="w-3 h-3" />
                      Counter: {swap.counterOffer.date} · {swap.counterOffer.shift}
                    </p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-2">
                  {swap.status === "proposed" && !isRecipient && isSelf && (
                    <p className="text-xs text-muted-foreground">Waiting for a response...</p>
                  )}
                  {swap.status === "proposed" && (isRecipient || !swap.recipientId) && !isSelf && (
                    <>
                      <Button size="sm" variant="outline" className="gap-1.5 text-xs min-h-[44px] sm:min-h-0 flex-1" onClick={() => onAction(swap.id, "counter")}>
                        <MessageSquare className="w-3.5 h-3.5" />Counter
                      </Button>
                      <Button size="sm" className="gap-1.5 text-xs min-h-[44px] sm:min-h-0 flex-1" onClick={() => onAction(swap.id, "accept")}>
                        <Check className="w-3.5 h-3.5" />Accept
                      </Button>
                    </>
                  )}
                  {swap.status === "proposed" && !swap.recipientId && !isSelf && (
                    <Button size="sm" className="gap-1.5 text-xs min-h-[44px] sm:min-h-0" onClick={() => onAction(swap.id, "claim")}>
                      <User className="w-3.5 h-3.5" />Claim Shift
                    </Button>
                  )}
                  {swap.status === "countered" && swap.proposerId === SELF_ID && (
                    <>
                      <Button size="sm" variant="outline" className="gap-1.5 text-destructive hover:text-destructive text-xs min-h-[44px] sm:min-h-0 flex-1" onClick={() => onAction(swap.id, "reject_counter")}>
                        <X className="w-3.5 h-3.5" />Decline
                      </Button>
                      <Button size="sm" className="gap-1.5 text-xs min-h-[44px] sm:min-h-0 flex-1" onClick={() => onAction(swap.id, "accept_counter")}>
                        <Check className="w-3.5 h-3.5" />Accept Counter
                      </Button>
                    </>
                  )}
                  {swap.status === "pending_admin" && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" />Awaiting admin approval
                    </p>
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
  const isMobile = useIsMobile();
  const { toast } = useToast();
  const { data: fetchedSwaps = [] } = useShiftSwaps();
  const [swaps, setSwaps] = useState<SwapRequest[]>([]);
  const [tradeOpen, setTradeOpen] = useState(false);

  // Sync fetched swaps into local state for optimistic UI
  useState(() => { setSwaps(fetchedSwaps); });
  if (swaps.length === 0 && fetchedSwaps.length > 0) setSwaps(fetchedSwaps);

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

  const tradingBlockSwaps = swaps.filter((s) => ["proposed", "countered"].includes(s.status));
  const pendingAdminSwaps = swaps.filter((s) => s.status === "pending_admin");
  const approvedSwaps = swaps.filter((s) => s.status === "approved");
  const deniedSwaps = swaps.filter((s) => s.status === "denied");

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight">
            {isAdmin ? "Approvals" : "Shift Swaps"}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isAdmin ? "Review and approve shift swaps" : "Propose, negotiate, and trade shifts"}
          </p>
        </div>
        {!isAdmin && (
          <Button className="gap-2 shrink-0" size={isMobile ? "sm" : "default"} onClick={() => setTradeOpen(true)}>
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Propose Trade</span>
            <span className="sm:hidden">Trade</span>
          </Button>
        )}
      </div>

      {/* Provider-only: workflow stepper */}
      {!isAdmin && (
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-muted/50 border border-border overflow-x-auto no-scrollbar">
          {[
            { icon: Send, label: "Propose", color: "bg-shift-morning/15 text-shift-morning" },
            { icon: MessageSquare, label: "Negotiate", color: "bg-shift-mid/15 text-shift-mid" },
            { icon: Check, label: "Agree", color: "bg-status-covered/15 text-status-covered" },
            { icon: ShieldCheck, label: "Admin OK", color: "bg-shift-evening/15 text-shift-evening" },
          ].map((step, i) => (
            <div key={step.label} className="flex items-center gap-2 shrink-0">
              {i > 0 && <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />}
              <div className="flex items-center gap-1.5">
                <div className={cn("w-6 h-6 rounded-full flex items-center justify-center shrink-0", step.color)}>
                  <step.icon className="w-3 h-3" />
                </div>
                <span className="text-xs font-medium text-muted-foreground">{step.label}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Admin View: Simple two-section layout ── */}
      {isAdmin ? (
        <div className="space-y-6">
          {/* Pending approvals */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-muted-foreground">
              Needs Approval {pendingAdminSwaps.length > 0 && `(${pendingAdminSwaps.length})`}
            </h2>
            {pendingAdminSwaps.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center space-y-2">
                  <ShieldCheck className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                  <p className="text-sm text-muted-foreground">No swaps awaiting approval</p>
                </CardContent>
              </Card>
            ) : (
              pendingAdminSwaps.map((swap) => (
                <AdminPendingCard key={swap.id} swap={swap} onAction={handleAction} />
              ))
            )}
          </div>

          {/* History */}
          {(approvedSwaps.length > 0 || deniedSwaps.length > 0) && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground">History</h2>
              {approvedSwaps.map((swap) => (
                <CompletedSwapCard key={swap.id} swap={swap} />
              ))}
              {deniedSwaps.map((swap) => (
                <CompletedSwapCard key={swap.id} swap={swap} />
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ── Provider View: Tabbed layout ── */
        <Tabs defaultValue="trading-block">
          <div className="relative">
            <div className="overflow-x-auto no-scrollbar">
              <TabsList className="w-auto inline-flex min-w-full sm:min-w-0">
                <TabsTrigger value="trading-block" className="gap-1.5 min-h-[44px] sm:min-h-0 whitespace-nowrap text-xs sm:text-sm px-3 sm:px-4">
                  <Package className="w-3.5 h-3.5" />
                  Trading Block
                  {tradingBlock.length > 0 && (
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{tradingBlock.length}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="pending" className="gap-1.5 min-h-[44px] sm:min-h-0 whitespace-nowrap text-xs sm:text-sm px-3 sm:px-4">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Pending
                  {pendingAdminSwaps.length > 0 && (
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{pendingAdminSwaps.length}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="history" className="gap-1.5 min-h-[44px] sm:min-h-0 whitespace-nowrap text-xs sm:text-sm px-3 sm:px-4">
                  <Check className="w-3.5 h-3.5" />
                  History
                </TabsTrigger>
              </TabsList>
            </div>
            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-background to-transparent pointer-events-none sm:hidden" />
          </div>

          <TabsContent value="trading-block" className="space-y-4 mt-4">
            <TradingBlockCard schedule={mockSchedule} />
            {tradingBlockSwaps.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground">Active Negotiations</h3>
                {tradingBlockSwaps.map((swap) => (
                  <ProviderSwapCard key={swap.id} swap={swap} onAction={handleAction} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="pending" className="space-y-3 mt-4">
            {pendingAdminSwaps.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center space-y-2">
                  <ShieldCheck className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                  <p className="text-sm text-muted-foreground">No pending swaps</p>
                </CardContent>
              </Card>
            ) : (
              pendingAdminSwaps.map((swap) => (
                <ProviderSwapCard key={swap.id} swap={swap} onAction={handleAction} />
              ))
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-3 mt-4">
            {approvedSwaps.length === 0 && deniedSwaps.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center space-y-2">
                  <ArrowLeftRight className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                  <p className="text-sm text-muted-foreground">No completed swaps yet</p>
                </CardContent>
              </Card>
            ) : (
              <>
                {approvedSwaps.map((swap) => (
                  <CompletedSwapCard key={swap.id} swap={swap} />
                ))}
                {deniedSwaps.map((swap) => (
                  <CompletedSwapCard key={swap.id} swap={swap} />
                ))}
              </>
            )}
          </TabsContent>
        </Tabs>
      )}

      <TradeProposalDialog
        open={tradeOpen}
        onOpenChange={setTradeOpen}
        schedule={mockSchedule}
      />
    </motion.div>
  );
};

export default ShiftSwaps;
