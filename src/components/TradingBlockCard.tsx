import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingBag, ArrowLeftRight,
  MessageSquare, ChevronDown, Send, Check, Tag, X, Flame,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useViewRole } from "@/components/AppLayout";
import { SELF_ID, shiftIcons } from "@/lib/constants";
import {
  tradingBlock, shiftColorMap, roleBadgeMap, shiftTypes,
  staffMembers, type TradingBlockItem, type TradingBlockOffer, type ShiftType, type ShiftAssignment,
} from "@/lib/mockData";

const selfStaff = staffMembers.find((s) => s.id === SELF_ID)!;

const acceptLabels = {
  anything: "Open to anything",
  "same-shift": "Same shift only",
  specific: "Specific request",
};

interface TradingBlockCardProps {
  schedule: Record<string, ShiftAssignment[]>;
}

// Compact shift pill
const ShiftPill = ({ day, shift }: { day: number; shift: ShiftType }) => {
  const Icon = shiftIcons[shift];
  return (
    <span className={cn("inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium", shiftColorMap[shift])}>
      <Icon className="w-3 h-3" />
      Mar {day} · {shift}
    </span>
  );
};

// ── Single Trading Block Item ──
const BlockItem = ({
  item,
  isExpanded,
  onToggle,
  onMakeOffer,
  onAcceptOffer,
}: {
  item: TradingBlockItem;
  isExpanded: boolean;
  onToggle: () => void;
  onMakeOffer: (itemId: string, message: string, shiftKeys: string[]) => void;
  onAcceptOffer: (itemId: string, offerId: string) => void;
}) => {
  const { role } = useViewRole();
  const isAdmin = role === "admin";
  const isMine = item.staffId === SELF_ID;
  const [offerMsg, setOfferMsg] = useState("");
  const [offerKeys, setOfferKeys] = useState<Set<string>>(new Set());

  // Find my shifts for offering
  const myShifts: { day: number; shift: ShiftType }[] = [];
  if (!isMine && !isAdmin) {
    // Will be populated from schedule prop passed through
  }

  const primaryShift = item.shifts[0];

  return (
    <div className={cn(
      "border rounded-xl overflow-hidden transition-all",
      isMine ? "border-primary/20 bg-primary/[0.02]" : "border-border"
    )}>
      {/* Collapsed: clean summary */}
      <button
        className="w-full p-3 text-left active:bg-muted/30 transition-colors"
        onClick={onToggle}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-semibold truncate">{item.staffName}</span>
            {isMine && <Badge variant="outline" className="text-[9px] shrink-0">You</Badge>}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {item.offers.length > 0 && (
              <Badge variant="secondary" className="text-[10px] gap-0.5">
                <Flame className="w-3 h-3" />{item.offers.length}
              </Badge>
            )}
            <ChevronDown className={cn("w-4 h-4 text-muted-foreground transition-transform", isExpanded && "rotate-180")} />
          </div>
        </div>

        {/* Shifts — single line of pills */}
        <div className="flex flex-wrap gap-1 mt-1.5">
          {item.shifts.map((s, i) => (
            <ShiftPill key={i} day={s.day} shift={s.shift} />
          ))}
        </div>

        {/* Note — one line */}
        {item.note && (
          <p className="text-xs text-muted-foreground mt-1.5 truncate">{item.note}</p>
        )}
      </button>

      {/* Expanded: offers + make offer */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="border-t border-border/50 px-3 pb-3 pt-2 space-y-3">
              {/* Meta */}
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span>{item.listedAt}</span>
                <span>·</span>
                <span>{acceptLabels[item.willingToAccept]}</span>
              </div>

              {/* Existing offers */}
              {item.offers.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-muted-foreground">Offers ({item.offers.length})</p>
                  {item.offers.map((offer) => (
                    <div key={offer.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{offer.fromStaffName}</p>
                        {offer.offerShifts.length > 0 ? (
                          <div className="flex flex-wrap gap-1 mt-0.5">
                            {offer.offerShifts.map((os, i) => (
                              <ShiftPill key={i} day={os.day} shift={os.shift} />
                            ))}
                          </div>
                        ) : (
                          <p className="text-[10px] text-muted-foreground">Taking without swap</p>
                        )}
                      </div>
                      {isMine && (
                        <Button size="sm" className="text-[10px] h-8 gap-1 shrink-0" onClick={() => onAcceptOffer(item.id, offer.id)}>
                          <Check className="w-3 h-3" />Accept
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Make an offer — simple for mobile */}
              {!isMine && !isAdmin && (
                <div className="space-y-2">
                  <Textarea
                    placeholder="Send a message with your offer..."
                    value={offerMsg}
                    onChange={(e) => setOfferMsg(e.target.value)}
                    className="min-h-[60px] text-xs resize-none"
                  />
                  <Button
                    size="sm"
                    className="w-full gap-1.5 min-h-[44px]"
                    onClick={() => {
                      onMakeOffer(item.id, offerMsg, Array.from(offerKeys));
                      setOfferMsg("");
                      setOfferKeys(new Set());
                    }}
                  >
                    <Send className="w-3.5 h-3.5" />Send Offer
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ── List My Shifts Form (simplified) ──
const ListShiftsForm = ({
  myShifts,
  onList,
  onCancel,
}: {
  myShifts: { day: number; shift: ShiftType }[];
  onList: (shiftKeys: string[], note: string) => void;
  onCancel: () => void;
}) => {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [note, setNote] = useState("");

  const toggle = (key: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  return (
    <div className="border border-secondary/30 rounded-xl p-3 bg-secondary/5 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold flex items-center gap-1.5">
          <Tag className="w-4 h-4 text-secondary" />
          List shifts for trade
        </p>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onCancel}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* Shift selector — simple tap grid */}
      <div className="grid grid-cols-2 gap-1.5 max-h-[160px] overflow-y-auto">
        {myShifts.slice(0, 16).map((s) => {
          const Icon = shiftIcons[s.shift];
          const key = `${s.day}-${s.shift}`;
          const isSelected = selected.has(key);
          return (
            <button
              key={key}
              onClick={() => toggle(key)}
              className={cn(
                "flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left transition-all text-xs min-h-[44px]",
                isSelected
                  ? "border-secondary bg-secondary/10 ring-1 ring-secondary/40"
                  : "border-border hover:border-secondary/30"
              )}
            >
              <div className={cn("w-6 h-6 rounded flex items-center justify-center shrink-0", shiftColorMap[s.shift])}>
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="font-medium">Mar {s.day}</p>
                <p className="text-[10px] text-muted-foreground">{s.shift}</p>
              </div>
              {isSelected && <Check className="w-3.5 h-3.5 text-secondary ml-auto" />}
            </button>
          );
        })}
      </div>

      <Textarea
        placeholder="Add context (optional)..."
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="min-h-[50px] text-xs resize-none"
      />

      <Button
        className="w-full gap-1.5 min-h-[44px]"
        onClick={() => onList(Array.from(selected), note)}
        disabled={selected.size === 0}
      >
        <ShoppingBag className="w-4 h-4" />
        List {selected.size || ""} Shift{selected.size !== 1 ? "s" : ""}
      </Button>
    </div>
  );
};

// ── Main Component ──
const TradingBlockCard = ({ schedule }: TradingBlockCardProps) => {
  const { role } = useViewRole();
  const isAdmin = role === "admin";
  const { toast } = useToast();
  const [items, setItems] = useState(tradingBlock);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showListForm, setShowListForm] = useState(false);

  // Find self's shifts
  const myShifts: { day: number; shift: ShiftType }[] = [];
  for (let day = 1; day <= 31; day++) {
    for (const st of shiftTypes) {
      if ((schedule[`${day}-${st}`] || []).some((a) => a.staffId === SELF_ID)) {
        myShifts.push({ day, shift: st });
      }
    }
  }

  const handleMakeOffer = (itemId: string, message: string, shiftKeys: string[]) => {
    const offerShifts = shiftKeys.map(k => {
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
        message: message || "I'm interested in this shift",
        createdAt: "Just now",
      };
      return { ...item, offers: [...item.offers, newOffer] };
    }));
    toast({ title: "Offer sent!" });
  };

  const handleListShifts = (shiftKeys: string[], note: string) => {
    const shifts = shiftKeys.map(k => {
      const [d, s] = k.split("-");
      return { day: parseInt(d), shift: s as ShiftType, coverage: "full" as const };
    });
    const newItem: TradingBlockItem = {
      id: `tb-${Date.now()}`,
      staffId: SELF_ID, staffName: selfStaff.name, role: selfStaff.role,
      shifts, note: note || "Available for trade",
      listedAt: "Just now", willingToAccept: "anything", offers: [],
    };
    setItems(prev => [newItem, ...prev]);
    toast({ title: "Listed!", description: `${shifts.length} shift${shifts.length > 1 ? "s" : ""} on the trading block.` });
    setShowListForm(false);
  };

  const handleAcceptOffer = (itemId: string, offerId: string) => {
    toast({ title: "Offer accepted!", description: "Sent to admin for approval." });
    setItems(prev => prev.filter(item => item.id !== itemId));
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-secondary" />
            Trading Block
            {items.length > 0 && <Badge variant="secondary" className="text-[10px]">{items.length}</Badge>}
          </CardTitle>
          {!isAdmin && !showListForm && (
            <Button size="sm" variant="outline" className="gap-1.5 text-xs min-h-[36px]" onClick={() => setShowListForm(true)}>
              <Tag className="w-3.5 h-3.5" />List Shifts
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-2 pt-0">
        {/* List form */}
        <AnimatePresence>
          {showListForm && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <ListShiftsForm
                myShifts={myShifts}
                onList={handleListShifts}
                onCancel={() => setShowListForm(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Items */}
        {items.map((item) => (
          <BlockItem
            key={item.id}
            item={item}
            isExpanded={expandedId === item.id}
            onToggle={() => setExpandedId(expandedId === item.id ? null : item.id)}
            onMakeOffer={handleMakeOffer}
            onAcceptOffer={handleAcceptOffer}
          />
        ))}

        {items.length === 0 && (
          <div className="py-6 text-center">
            <ArrowLeftRight className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No shifts on the trading block</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TradingBlockCard;
