import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingBag, Sun, Moon, Sunset, Phone, Calendar, ArrowLeftRight,
  MessageSquare, ChevronDown, ChevronUp, Send, Check, Tag, Plus, X, Flame, Layers,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useViewRole } from "@/components/AppLayout";
import {
  tradingBlock, shiftColorMap, roleBadgeMap, shiftTypes,
  staffMembers, type TradingBlockItem, type TradingBlockOffer, type ShiftType, type ShiftAssignment,
} from "@/lib/mockData";

const SELF_ID = "1";
const selfStaff = staffMembers.find((s) => s.id === SELF_ID)!;

const shiftIcons: Record<ShiftType, typeof Sun> = {
  Morning: Sun, Mid: Sunset, Evening: Moon, "On-Call": Phone,
};

const acceptLabels = {
  anything: "Open to anything",
  "same-shift": "Same shift type only",
  specific: "Specific request",
};

const coverageLabel = (c: string) => c === "first-half" ? "1st half" : c === "second-half" ? "2nd half" : "";

interface TradingBlockCardProps {
  schedule: Record<string, ShiftAssignment[]>;
}

// Mini shift badge used throughout
const ShiftBadge = ({ day, shift, coverage }: { day: number; shift: ShiftType; coverage: string }) => {
  const Icon = shiftIcons[shift];
  const isPartial = coverage !== "full";
  return (
    <div className={cn("inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium", shiftColorMap[shift])}>
      <Icon className="w-3 h-3" />
      <span>Mar {day} · {shift}</span>
      {isPartial && <span className="opacity-70">({coverageLabel(coverage)})</span>}
    </div>
  );
};

const TradingBlockCard = ({ schedule }: TradingBlockCardProps) => {
  const { role } = useViewRole();
  const isAdmin = role === "admin";
  const { toast } = useToast();
  const [items, setItems] = useState(tradingBlock);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [offerMessage, setOfferMessage] = useState("");
  const [offerShiftKeys, setOfferShiftKeys] = useState<Set<string>>(new Set());
  const [showListDialog, setShowListDialog] = useState(false);
  const [listNote, setListNote] = useState("");
  const [listShiftKeys, setListShiftKeys] = useState<Set<string>>(new Set());
  const [listCoverageMap, setListCoverageMap] = useState<Record<string, "full" | "first-half" | "second-half">>({});
  const [listAccept, setListAccept] = useState<"anything" | "same-shift" | "specific">("anything");

  // Find self's shifts
  const myShifts: { day: number; shift: ShiftType }[] = [];
  for (let day = 1; day <= 31; day++) {
    for (const st of shiftTypes) {
      if ((schedule[`${day}-${st}`] || []).some((a) => a.staffId === SELF_ID)) {
        myShifts.push({ day, shift: st });
      }
    }
  }

  const toggleListShift = (key: string) => {
    setListShiftKeys(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  const toggleOfferShift = (key: string) => {
    setOfferShiftKeys(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  const handleMakeOffer = (itemId: string) => {
    const offerShifts = Array.from(offerShiftKeys).map(k => {
      const [d, s] = k.split("-");
      return { day: parseInt(d), shift: s as ShiftType, coverage: "full" as const };
    });
    setItems(prev => prev.map(item => {
      if (item.id !== itemId) return item;
      const newOffer: TradingBlockOffer = {
        id: `tbo-${Date.now()}`,
        fromStaffId: SELF_ID,
        fromStaffName: selfStaff.name,
        fromRole: selfStaff.role,
        offerShifts,
        message: offerMessage || "I'm interested in this shift",
        createdAt: "Just now",
      };
      return { ...item, offers: [...item.offers, newOffer] };
    }));
    toast({ title: "Offer Sent!" });
    setOfferMessage("");
    setOfferShiftKeys(new Set());
  };

  const handleListShift = () => {
    if (listShiftKeys.size === 0) return;
    const shifts = Array.from(listShiftKeys).map(k => {
      const [d, s] = k.split("-");
      return { day: parseInt(d), shift: s as ShiftType, coverage: listCoverageMap[k] || "full" as const };
    });
    const newItem: TradingBlockItem = {
      id: `tb-${Date.now()}`,
      staffId: SELF_ID, staffName: selfStaff.name, role: selfStaff.role,
      shifts,
      note: listNote || "Available for trade",
      listedAt: "Just now",
      willingToAccept: listAccept,
      offers: [],
    };
    setItems(prev => [newItem, ...prev]);
    toast({ title: "Listed!", description: `${shifts.length} shift${shifts.length > 1 ? "s" : ""} on the trading block.` });
    setShowListDialog(false);
    setListNote("");
    setListShiftKeys(new Set());
    setListCoverageMap({});
    setListAccept("anything");
  };

  const handleAcceptOffer = (itemId: string, offerId: string) => {
    toast({ title: "Offer Accepted!", description: "Sent to admin for approval." });
    setItems(prev => prev.filter(item => item.id !== itemId));
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-secondary" />
            Trading Block
            <Badge variant="secondary" className="text-[10px]">{items.length}</Badge>
          </CardTitle>
          {!isAdmin && (
            <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={() => setShowListDialog(!showListDialog)}>
              <Tag className="w-3.5 h-3.5" />List My Shifts
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">Shifts available for trade — full or partial coverage</p>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* List your shifts form */}
        <AnimatePresence>
          {showListDialog && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="border border-secondary/30 rounded-xl p-4 bg-secondary/5 space-y-3 mb-3">
                <p className="text-sm font-semibold flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-secondary" />
                  Put shifts on the block
                  {listShiftKeys.size > 0 && <Badge variant="secondary" className="text-[10px]">{listShiftKeys.size} selected</Badge>}
                </p>

                {/* Multi-select shift grid */}
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1.5">Select shifts (multi-select)</p>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-[140px] overflow-y-auto">
                    {myShifts.slice(0, 20).map((s) => {
                      const Icon = shiftIcons[s.shift];
                      const key = `${s.day}-${s.shift}`;
                      const selected = listShiftKeys.has(key);
                      return (
                        <button key={key} onClick={() => toggleListShift(key)} className={cn(
                          "flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-left transition-all text-xs",
                          selected ? "border-secondary bg-secondary/10 ring-1 ring-secondary/40" : "border-border hover:border-secondary/30"
                        )}>
                          <div className={cn("w-5 h-5 rounded flex items-center justify-center shrink-0", shiftColorMap[s.shift])}><Icon className="w-3 h-3" /></div>
                          <div>
                            <p className="font-medium leading-none">Mar {s.day}</p>
                            <p className="text-[9px] text-muted-foreground">{s.shift}</p>
                          </div>
                          {selected && <Check className="w-3 h-3 text-secondary ml-auto" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Coverage per selected shift */}
                {listShiftKeys.size > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground">Coverage type per shift</p>
                    {Array.from(listShiftKeys).map(key => {
                      const [d, s] = key.split("-");
                      const cov = listCoverageMap[key] || "full";
                      return (
                        <div key={key} className="flex items-center gap-2">
                          <ShiftBadge day={parseInt(d)} shift={s as ShiftType} coverage={cov} />
                          <Select value={cov} onValueChange={(v) => setListCoverageMap(prev => ({ ...prev, [key]: v as any }))}>
                            <SelectTrigger className="h-6 text-[10px] w-32"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="full" className="text-xs">Full shift</SelectItem>
                              <SelectItem value="first-half" className="text-xs">First half</SelectItem>
                              <SelectItem value="second-half" className="text-xs">Second half</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Willing to accept */}
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1.5">Willing to accept</p>
                  <div className="flex gap-1.5 flex-wrap">
                    {(["anything", "same-shift", "specific"] as const).map(opt => (
                      <Button key={opt} size="sm" variant={listAccept === opt ? "default" : "outline"} className="text-[11px] h-7" onClick={() => setListAccept(opt)}>
                        {acceptLabels[opt]}
                      </Button>
                    ))}
                  </div>
                </div>

                <Textarea placeholder="Add context..." value={listNote} onChange={(e) => setListNote(e.target.value)} className="min-h-[50px] text-sm resize-none" />
                <div className="flex gap-2 justify-end">
                  <Button size="sm" variant="ghost" onClick={() => setShowListDialog(false)}>Cancel</Button>
                  <Button size="sm" className="gap-1.5" onClick={handleListShift} disabled={listShiftKeys.size === 0}>
                    <ShoppingBag className="w-3.5 h-3.5" />List {listShiftKeys.size} Shift{listShiftKeys.size !== 1 ? "s" : ""}
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Trading block items */}
        {items.map((item) => {
          const expanded = expandedId === item.id;
          const isMine = item.staffId === SELF_ID;
          const hasOffers = item.offers.length > 0;
          const isMulti = item.shifts.length > 1;
          const hasPartial = item.shifts.some(s => s.coverage !== "full");
          const primaryShift = item.shifts[0];
          const PrimaryIcon = shiftIcons[primaryShift.shift];

          return (
            <motion.div key={item.id} layout className={cn("border rounded-xl overflow-hidden transition-all", isMine ? "border-primary/20 bg-primary/[0.02]" : "border-border")}>
              <div className="flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/30 transition-colors" onClick={() => setExpandedId(expanded ? null : item.id)}>
                {/* Shift badge stack */}
                <div className="relative shrink-0">
                  <div className={cn("w-12 h-12 rounded-xl flex flex-col items-center justify-center", shiftColorMap[primaryShift.shift])}>
                    <PrimaryIcon className="w-4 h-4" />
                    <span className="text-[9px] font-bold mt-0.5">Mar {primaryShift.day}</span>
                  </div>
                  {isMulti && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-[9px] font-bold">
                      {item.shifts.length}
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold">{item.staffName}</span>
                    <Badge className={cn("text-[9px]", roleBadgeMap[item.role])}>{item.role}</Badge>
                    {isMine && <Badge variant="outline" className="text-[9px]">Yours</Badge>}
                    {isMulti && <Badge variant="secondary" className="text-[9px] gap-0.5"><Layers className="w-2.5 h-2.5" />{item.shifts.length} shifts</Badge>}
                    {hasPartial && <Badge variant="outline" className="text-[9px] border-shift-mid/40 text-shift-mid">Partial</Badge>}
                  </div>
                  {/* Show all shifts inline */}
                  <div className="flex flex-wrap gap-1 mt-1">
                    {item.shifts.map((s, i) => (
                      <ShiftBadge key={i} day={s.day} shift={s.shift} coverage={s.coverage} />
                    ))}
                  </div>
                  {item.note && (
                    <div className="flex items-start gap-1.5 mt-1.5 px-2 py-1.5 rounded-md bg-amber-500/10 border border-amber-500/20">
                      <MessageSquare className="w-3 h-3 text-amber-600 mt-0.5 shrink-0" />
                      <p className="text-xs font-medium text-amber-700 dark:text-amber-400">{item.note}</p>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {hasOffers && (
                    <Badge variant="secondary" className="text-[10px] gap-1"><Flame className="w-3 h-3" />{item.offers.length}</Badge>
                  )}
                  <span className="text-xs text-muted-foreground hidden sm:block">{item.listedAt}</span>
                  {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                </div>
              </div>

              <AnimatePresence>
                {expanded && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="border-t border-border/50 px-3 pb-3 pt-3 space-y-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[9px] gap-1"><ArrowLeftRight className="w-2.5 h-2.5" />{acceptLabels[item.willingToAccept]}</Badge>
                        {item.specificRequest && <span className="text-[10px] text-muted-foreground">· {item.specificRequest}</span>}
                      </div>

                      {/* Offers */}
                      {item.offers.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Offers</p>
                          {item.offers.map((offer) => (
                            <div key={offer.id} className="flex items-start gap-2 p-2.5 rounded-lg bg-muted/50 border border-border/50">
                              <div className="w-7 h-7 rounded-full bg-card flex items-center justify-center text-[9px] font-bold shrink-0">
                                {offer.fromStaffName.split(" ").map(n => n[0]).join("").slice(0, 2)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-semibold">{offer.fromStaffName}</span>
                                  <Badge className={cn("text-[8px]", roleBadgeMap[offer.fromRole])}>{offer.fromRole}</Badge>
                                </div>
                                {offer.offerShifts.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    <span className="text-[10px] text-muted-foreground">Offering:</span>
                                    {offer.offerShifts.map((os, i) => (
                                      <ShiftBadge key={i} day={os.day} shift={os.shift} coverage={os.coverage} />
                                    ))}
                                  </div>
                                )}
                                {offer.offerShifts.length === 0 && (
                                  <p className="text-[10px] text-muted-foreground mt-0.5">No swap — just taking it</p>
                                )}
                                <p className="text-[11px] text-muted-foreground mt-1">"{offer.message}"</p>
                              </div>
                              {isMine && (
                                <Button size="sm" className="text-[10px] h-7 gap-1 shrink-0" onClick={() => handleAcceptOffer(item.id, offer.id)}>
                                  <Check className="w-3 h-3" />Accept
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Make offer */}
                      {!isMine && !isAdmin && (
                        <div className="space-y-2 p-3 rounded-lg border border-dashed border-secondary/30 bg-secondary/[0.03]">
                          <p className="text-xs font-semibold flex items-center gap-1.5">
                            <Send className="w-3.5 h-3.5 text-secondary" />Make an offer
                          </p>
                          <div>
                            <p className="text-[10px] text-muted-foreground mb-1">Offer shifts in return (multi-select, optional)</p>
                            <div className="flex gap-1 flex-wrap max-h-[80px] overflow-y-auto">
                              {myShifts.slice(0, 10).map(s => {
                                const SIcon = shiftIcons[s.shift];
                                const key = `${s.day}-${s.shift}`;
                                const selected = offerShiftKeys.has(key);
                                return (
                                  <button key={key} onClick={() => toggleOfferShift(key)} className={cn(
                                    "flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] transition-all",
                                    selected ? "border-secondary bg-secondary/10 ring-1 ring-secondary/30" : "border-border hover:border-secondary/30"
                                  )}>
                                    <SIcon className="w-3 h-3" />Mar {s.day} {s.shift}
                                    {selected && <Check className="w-2.5 h-2.5 text-secondary" />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                          <Textarea placeholder="Send a message..." value={offerMessage} onChange={(e) => setOfferMessage(e.target.value)} className="min-h-[40px] text-xs resize-none" />
                          <Button size="sm" className="gap-1.5 text-xs" onClick={() => handleMakeOffer(item.id)}>
                            <Send className="w-3.5 h-3.5" />Send Offer
                          </Button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}

        {items.length === 0 && (
          <div className="text-center py-6 text-sm text-muted-foreground">No shifts on the trading block.</div>
        )}
      </CardContent>
    </Card>
  );
};

export default TradingBlockCard;
