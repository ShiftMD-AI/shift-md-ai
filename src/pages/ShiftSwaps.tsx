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

const SwapCard = ({ swap, isAdmin, onAction }: {
  swap: SwapRequest;
  isAdmin: boolean;
  onAction: (id: number, action: string) => void;
}) => {
  const [expanded, setExpanded] = useState(false);
  const isMobile = useIsMobile();
  const status = statusConfig[swap.status];
  const StatusIcon = status.icon;
  const isSelf = swap.proposerId === SELF_ID || swap.recipientId === SELF_ID;
  const isRecipient = swap.recipientId === SELF_ID;
  const isOneSided = !swap.requesting && !swap.counterOffer;

  return (
    <Card className={cn("transition-all", isSelf && !isAdmin && "ring-1 ring-primary/20")}>
      <CardContent className="p-0">
        {/* Mobile: stacked layout */}
        <div
          className="p-4 cursor-pointer active:bg-muted/30 transition-colors"
          onClick={() => setExpanded(!expanded)}
        >
          {/* Top row: names + status */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <span className="font-semibold text-sm">{swap.proposerName}</span>
              {isOneSided ? (
                <Badge variant="outline" className="text-[10px]">Open</Badge>
              ) : (
                <>
                  <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
                  <span className="font-semibold text-sm">{swap.recipientName || "Anyone"}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Badge className={cn("text-[10px] border-0 gap-1 whitespace-nowrap", status.color)}>
                <StatusIcon className="w-3 h-3" />
                {isMobile ? status.shortLabel : status.label}
              </Badge>
              {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
            </div>
          </div>

          {/* Shift details - stacked on mobile */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 mt-2">
            <div className="px-2.5 py-1.5 rounded bg-muted text-xs">
              <span className="text-muted-foreground">Giving: </span>
              <span className="font-medium">{swap.offering.date} · {swap.offering.shift}</span>
            </div>
            {swap.requesting && (
              <>
                <ArrowLeftRight className="w-3 h-3 text-muted-foreground hidden sm:block" />
                <div className="px-2.5 py-1.5 rounded bg-muted text-xs">
                  <span className="text-muted-foreground">Wants: </span>
                  <span className="font-medium">{swap.requesting.date} · {swap.requesting.shift}</span>
                </div>
              </>
            )}
          </div>

          <p className="text-xs text-muted-foreground mt-2 line-clamp-2">"{swap.reason}" · {swap.createdAt}</p>
        </div>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-4 pt-0 border-t border-border/50">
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
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mt-3">
                  {isAdmin && swap.status === "pending_admin" && (
                    <>
                      <Button size="sm" variant="outline" className="gap-1 text-destructive hover:text-destructive text-xs min-h-[44px] sm:min-h-0" onClick={() => onAction(swap.id, "deny")}>
                        <X className="w-3 h-3" />Deny
                      </Button>
                      <Button size="sm" className="gap-1 text-xs min-h-[44px] sm:min-h-0" onClick={() => onAction(swap.id, "approve")}>
                        <Check className="w-3 h-3" />Approve Swap
                      </Button>
                    </>
                  )}
                  {!isAdmin && (
                    <>
                      {swap.status === "proposed" && !isRecipient && isSelf && (
                        <p className="text-xs text-muted-foreground">Waiting for a response…</p>
                      )}
                      {swap.status === "proposed" && (isRecipient || !swap.recipientId) && !isSelf && (
                        <>
                          <Button size="sm" variant="outline" className="gap-1 text-xs min-h-[44px] sm:min-h-0" onClick={() => onAction(swap.id, "counter")}>
                            <MessageSquare className="w-3 h-3" />Counter Offer
                          </Button>
                          <Button size="sm" className="gap-1 text-xs min-h-[44px] sm:min-h-0" onClick={() => onAction(swap.id, "accept")}>
                            <Check className="w-3 h-3" />Accept Trade
                          </Button>
                        </>
                      )}
                      {swap.status === "proposed" && !swap.recipientId && !isSelf && (
                        <Button size="sm" className="gap-1 text-xs min-h-[44px] sm:min-h-0" onClick={() => onAction(swap.id, "claim")}>
                          <User className="w-3 h-3" />Claim This Shift
                        </Button>
                      )}
                      {swap.status === "countered" && swap.proposerId === SELF_ID && (
                        <>
                          <Button size="sm" variant="outline" className="gap-1 text-destructive hover:text-destructive text-xs min-h-[44px] sm:min-h-0" onClick={() => onAction(swap.id, "reject_counter")}>
                            <X className="w-3 h-3" />Decline Counter
                          </Button>
                          <Button size="sm" className="gap-1 text-xs min-h-[44px] sm:min-h-0" onClick={() => onAction(swap.id, "accept_counter")}>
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
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight">Shift Swaps</h1>
          <p className="text-sm text-muted-foreground mt-0.5 sm:mt-1">
            {isAdmin ? "Review and approve agreed swaps" : "Propose, negotiate, and trade shifts"}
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

      {/* Workflow stepper — vertical on mobile, horizontal on desktop */}
      {!isAdmin && (
        <div className="p-3 rounded-lg bg-muted/50 border border-border">
          {/* Mobile: compact vertical */}
          <div className="flex sm:hidden items-center gap-3 overflow-x-auto no-scrollbar">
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
                  <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">{step.label}</span>
                </div>
              </div>
            ))}
          </div>
          {/* Desktop: horizontal */}
          <div className="hidden sm:flex items-center gap-6 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5"><div className="w-5 h-5 rounded-full bg-shift-morning/15 flex items-center justify-center"><Send className="w-2.5 h-2.5 text-shift-morning" /></div>Propose</div>
            <ArrowRight className="w-3 h-3" />
            <div className="flex items-center gap-1.5"><div className="w-5 h-5 rounded-full bg-shift-mid/15 flex items-center justify-center"><MessageSquare className="w-2.5 h-2.5 text-shift-mid" /></div>Negotiate</div>
            <ArrowRight className="w-3 h-3" />
            <div className="flex items-center gap-1.5"><div className="w-5 h-5 rounded-full bg-status-covered/15 flex items-center justify-center"><Check className="w-2.5 h-2.5 text-status-covered" /></div>Agree</div>
            <ArrowRight className="w-3 h-3" />
            <div className="flex items-center gap-1.5"><div className="w-5 h-5 rounded-full bg-shift-evening/15 flex items-center justify-center"><ShieldCheck className="w-2.5 h-2.5 text-shift-evening" /></div>Admin Approves</div>
          </div>
        </div>
      )}

      <Tabs defaultValue="trading-block">
        {/* Scrollable tab bar with fade indicators */}
        <div className="relative">
          <div className="overflow-x-auto no-scrollbar">
            <TabsList className="w-auto inline-flex min-w-full sm:min-w-0">
              <TabsTrigger value="trading-block" className="gap-1.5 min-h-[44px] sm:min-h-0 whitespace-nowrap text-xs sm:text-sm px-3 sm:px-4">
                <Package className="w-3.5 h-3.5" />
                <span>Trading Block</span>
                {tradingBlock.length > 0 && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{tradingBlock.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="pending" className="gap-1.5 min-h-[44px] sm:min-h-0 whitespace-nowrap text-xs sm:text-sm px-3 sm:px-4">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Pending</span>
                {pendingAdminSwaps.length > 0 && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{pendingAdminSwaps.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="approved" className="gap-1.5 min-h-[44px] sm:min-h-0 whitespace-nowrap text-xs sm:text-sm px-3 sm:px-4">
                <Check className="w-3.5 h-3.5" />
                <span>Approved</span>
                {approvedSwaps.length > 0 && (
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">{approvedSwaps.length}</Badge>
                )}
              </TabsTrigger>
            </TabsList>
          </div>
          {/* Right fade indicator */}
          <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-background to-transparent pointer-events-none sm:hidden" />
        </div>

        {/* Trading Block */}
        <TabsContent value="trading-block" className="space-y-4 mt-4">
          <TradingBlockCard schedule={mockSchedule} />

          {/* Active negotiations */}
          {tradingBlockSwaps.length > 0 && (
            <div className="space-y-3 mt-4">
              <h3 className="text-sm font-semibold text-muted-foreground">Active Negotiations</h3>
              {tradingBlockSwaps.map((swap) => (
                <SwapCard key={swap.id} swap={swap} isAdmin={isAdmin} onAction={handleAction} />
              ))}
            </div>
          )}
        </TabsContent>

        {/* Pending Admin Approval */}
        <TabsContent value="pending" className="space-y-3 mt-4">
          {pendingAdminSwaps.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-muted mx-auto flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium">No swaps awaiting approval</p>
                  <p className="text-xs text-muted-foreground mt-1">When team members request shift swaps, they'll appear here for your review.</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            pendingAdminSwaps.map((swap) => (
              <SwapCard key={swap.id} swap={swap} isAdmin={isAdmin} onAction={handleAction} />
            ))
          )}
        </TabsContent>

        {/* Approved */}
        <TabsContent value="approved" className="space-y-3 mt-4">
          {approvedSwaps.length === 0 && deniedSwaps.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-muted mx-auto flex items-center justify-center">
                  <ArrowLeftRight className="w-6 h-6 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium">No completed swaps yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Approved and denied swap requests will show up here.</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              {approvedSwaps.map((swap) => (
                <SwapCard key={swap.id} swap={swap} isAdmin={isAdmin} onAction={handleAction} />
              ))}
              {deniedSwaps.length > 0 && (
                <div className="space-y-3 mt-6">
                  <h3 className="text-sm font-semibold text-muted-foreground">Denied</h3>
                  {deniedSwaps.map((swap) => (
                    <SwapCard key={swap.id} swap={swap} isAdmin={isAdmin} onAction={handleAction} />
                  ))}
                </div>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>

      {/* Trade Proposal Dialog */}
      <TradeProposalDialog
        open={tradeOpen}
        onOpenChange={setTradeOpen}
        schedule={mockSchedule}
      />
    </motion.div>
  );
};

export default ShiftSwaps;
