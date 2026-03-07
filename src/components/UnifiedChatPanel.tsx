import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageCircle, X, Send, Stethoscope, Loader2, ArrowLeft,
  Clock, Users, Bot, MessageSquare, Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useConversations, useSendMessage, getConversationList, type DirectMessage } from "@/hooks/useDirectMessages";
import { useStaffMembers } from "@/hooks/useStaffMembers";
import { useE2ECrypto } from "@/hooks/useE2ECrypto";
import { formatDistanceToNow } from "date-fns";
import {
  staffMembers as mockStaff, buildMockSchedule, shiftTypes, dayNames, getDayOfWeek,
  tradingBlock, leaveRequests,
  type ShiftType, type ShiftAssignment,
} from "@/lib/mockData";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

type AiMsg = { role: "user" | "assistant"; content: string };
type View = "home" | "ai" | "dm-list" | "dm-chat" | "new-dm";

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/provider-chat`;
const SELF_ID = "1";

const QUICK_PROMPTS = [
  "Who am I working with today?",
  "What shifts do I have this week?",
  "Are there any open shifts I can pick up?",
];

/* ------------------------------------------------------------------ */
/*  Schedule context builder (for AI)                                  */
/* ------------------------------------------------------------------ */
function buildScheduleContext(schedule: Record<string, ShiftAssignment[]>): string {
  const today = new Date();
  const currentDay = today.getDate();
  const selfStaff = mockStaff.find((s) => s.id === SELF_ID);
  if (!selfStaff) return "";

  const shiftLabel = (s: ShiftType) =>
    s === "Morning" ? "Morning (8a-4p)" : s === "Mid" ? "Mid (12p-12a)" : s === "Evening" ? "Evening (4p-12a)" : "On-Call (10p-6a)";

  const lines: string[] = [];
  lines.push(`Current provider: ${selfStaff.name} (${selfStaff.role}, ${selfStaff.type === "FT" ? "Full-Time" : "Part-Time"})`);
  lines.push(`Today is March ${currentDay}, 2026 (${dayNames[getDayOfWeek(currentDay)]})`);
  lines.push("");

  lines.push("=== TODAY'S SCHEDULE ===");
  for (const shift of shiftTypes) {
    const key = `${currentDay}-${shift}`;
    const assignments = schedule[key] || [];
    const names = assignments.map((a) => `${a.staffName} (${a.role})`).join(", ");
    const isSelfOnShift = assignments.some((a) => a.staffId === SELF_ID);
    lines.push(`${shiftLabel(shift)}: ${names || "OPEN"}${isSelfOnShift ? " ← YOU" : ""}`);
  }
  lines.push("");

  const weekStart = Math.max(1, currentDay);
  const weekEnd = Math.min(31, currentDay + 6);
  lines.push("=== YOUR SHIFTS THIS WEEK ===");
  for (let d = weekStart; d <= weekEnd; d++) {
    const dow = dayNames[getDayOfWeek(d)];
    const myShifts: string[] = [];
    for (const shift of shiftTypes) {
      const key = `${d}-${shift}`;
      const assignments = schedule[key] || [];
      if (assignments.some((a) => a.staffId === SELF_ID)) {
        const coworkers = assignments.filter((a) => a.staffId !== SELF_ID).map((a) => `${a.staffName} (${a.role})`);
        myShifts.push(`${shift} — with ${coworkers.join(", ") || "solo"}`);
      }
    }
    lines.push(myShifts.length > 0 ? `${dow} Mar ${d}: ${myShifts.join("; ")}` : `${dow} Mar ${d}: OFF`);
  }
  lines.push("");

  const getRequired = (shift: ShiftType) => (shift === "Mid" ? 2 : shift === "On-Call" ? 1 : 3);
  const openShifts: string[] = [];
  for (let d = currentDay; d <= Math.min(31, currentDay + 13); d++) {
    for (const shift of shiftTypes) {
      const key = `${d}-${shift}`;
      const assignments = schedule[key] || [];
      const required = getRequired(shift);
      if (assignments.length < required) {
        const dow = dayNames[getDayOfWeek(d)];
        openShifts.push(`${dow} Mar ${d} ${shift}: ${assignments.length}/${required} staffed (need ${required - assignments.length} more)`);
      }
    }
  }
  if (openShifts.length > 0) { lines.push("=== OPEN SHIFTS (next 2 weeks) ==="); lines.push(...openShifts); lines.push(""); }

  if (tradingBlock.length > 0) {
    lines.push("=== SHIFTS ON TRADE BLOCK ===");
    for (const item of tradingBlock) {
      const shiftsDesc = item.shifts.map((s) => `Mar ${s.day} ${s.shift}`).join(", ");
      lines.push(`${item.staffName}: ${shiftsDesc} — "${item.note}"`);
    }
    lines.push("");
  }

  if (leaveRequests.length > 0) {
    lines.push("=== LEAVE REQUESTS ===");
    for (const lr of leaveRequests) lines.push(`${lr.staffName}: ${lr.leaveType} Mar ${lr.startDay}-${lr.endDay} (${lr.status})`);
    lines.push("");
  }

  lines.push("=== YOUR LEAVE BANK ===");
  lines.push(`PTO: ${selfStaff.leaveBank.pto.total - selfStaff.leaveBank.pto.used} remaining`);
  lines.push(`Sick: ${selfStaff.leaveBank.sick.total - selfStaff.leaveBank.sick.used} remaining`);
  lines.push(`CME: ${selfStaff.leaveBank.cme.total - selfStaff.leaveBank.cme.used} remaining`);

  lines.push(""); lines.push("=== TEAM ROSTER ===");
  for (const s of mockStaff) lines.push(`${s.name} — ${s.role}, ${s.type === "FT" ? "Full-Time" : "Part-Time"}, Seniority: ${s.seniority}yr`);

  return lines.join("\n");
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */
const UnifiedChatPanel = () => {
  const { toast } = useToast();
  const { user, isDemo } = useAuth();

  /* --- state --- */
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("home");
  const [activeDmPartner, setActiveDmPartner] = useState<string | null>(null);

  // AI state
  const [aiMessages, setAiMessages] = useState<AiMsg[]>([]);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  // DM state
  const [dmInput, setDmInput] = useState("");
  const { data: allDms = [] } = useConversations();
  const { data: staff = [] } = useStaffMembers();
  const sendDm = useSendMessage();
  const { encrypt, decrypt, isEncrypted: isE2E } = useE2ECrypto();
  const [decryptedMessages, setDecryptedMessages] = useState<Record<string, string>>({});

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const schedule = useMemo(() => buildMockSchedule(), []);
  const scheduleContext = useMemo(() => buildScheduleContext(schedule), [schedule]);

  const conversations = useMemo(
    () => (user?.id ? getConversationList(allDms, user.id) : []),
    [allDms, user?.id]
  );

  const dmChatMessages = useMemo(
    () => activeDmPartner
      ? allDms.filter(
          (m) =>
            (m.sender_id === activeDmPartner && m.recipient_id === user?.id) ||
            (m.sender_id === user?.id && m.recipient_id === activeDmPartner)
        )
      : [],
    [allDms, activeDmPartner, user?.id]
  );

  const totalUnread = conversations.reduce((sum, c) => sum + c.unread, 0);
  const messagableStaff = isDemo
    ? staff.filter((s) => s.id !== SELF_ID)
    : staff.filter((s) => s.userId && s.userId !== user?.id);

  const getStaffIdentifier = (s: { id: string; userId?: string | null }) =>
    isDemo ? s.id : s.userId!;

  const getStaffName = (userId: string) => {
    const found = staff.find((s) => (isDemo ? s.id === userId : s.userId === userId));
    return found?.name || "Unknown";
  };
  const getStaffInitials = (userId: string) => {
    const found = staff.find((s) => (isDemo ? s.id === userId : s.userId === userId));
    return found?.initials || "?";
  };

  /* --- scroll & focus --- */
  useEffect(() => { scrollRef.current && (scrollRef.current.scrollTop = scrollRef.current.scrollHeight); }, [aiMessages, dmChatMessages, decryptedMessages]);
  useEffect(() => { if (open && inputRef.current) inputRef.current.focus(); }, [open, view, activeDmPartner]);

  /* --- decrypt DM messages --- */
  useEffect(() => {
    const decryptAll = async () => {
      for (const msg of dmChatMessages) {
        if (!decryptedMessages[msg.id] && isE2E(msg.message)) {
          const plain = await decrypt(msg.message);
          setDecryptedMessages((prev) => ({ ...prev, [msg.id]: plain }));
        }
      }
    };
    if (dmChatMessages.length > 0) decryptAll();
  }, [dmChatMessages, decrypt, isE2E, decryptedMessages]);

  const getDisplayMessage = (msg: DirectMessage) => {
    if (isE2E(msg.message)) return decryptedMessages[msg.id] || "Decrypting…";
    return msg.message;
  };

  /* --- AI streaming --- */
  const streamChat = useCallback(async (allMessages: AiMsg[]) => {
    setAiLoading(true);
    let assistantSoFar = "";
    const upsertAssistant = (chunk: string) => {
      assistantSoFar += chunk;
      setAiMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
        return [...prev, { role: "assistant", content: assistantSoFar }];
      });
    };
    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
        body: JSON.stringify({ messages: allMessages, scheduleContext }),
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Something went wrong" }));
        toast({ title: "Shift Buddy", description: err.error || "Something went wrong", variant: "destructive" });
        setAiLoading(false);
        return;
      }
      if (!resp.body) throw new Error("No response body");
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";
      let streamDone = false;
      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });
        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") { streamDone = true; break; }
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) upsertAssistant(content);
          } catch { textBuffer = line + "\n" + textBuffer; break; }
        }
      }
      if (textBuffer.trim()) {
        for (let raw of textBuffer.split("\n")) {
          if (!raw) continue;
          if (raw.endsWith("\r")) raw = raw.slice(0, -1);
          if (raw.startsWith(":") || raw.trim() === "") continue;
          if (!raw.startsWith("data: ")) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) upsertAssistant(content);
          } catch { /* ignore */ }
        }
      }
    } catch (e) {
      console.error("Shift Buddy chat error:", e);
      toast({ title: "Shift Buddy", description: "Connection lost. Please try again.", variant: "destructive" });
    } finally { setAiLoading(false); }
  }, [toast, scheduleContext]);

  const sendAi = async (text: string) => {
    if (!text.trim() || aiLoading) return;
    const userMsg: AiMsg = { role: "user", content: text.trim() };
    const newMessages = [...aiMessages, userMsg];
    setAiMessages(newMessages);
    setAiInput("");
    await streamChat(newMessages);
  };

  const handleSendDm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dmInput.trim() || !activeDmPartner || sendDm.isPending) return;
    const encrypted = await encrypt(dmInput.trim(), activeDmPartner);
    await sendDm.mutateAsync({ recipientId: activeDmPartner, message: encrypted });
    setDmInput("");
  };

  /* --- navigation helpers --- */
  const goHome = () => { setView("home"); setActiveDmPartner(null); };
  const openAi = () => setView("ai");
  const openDmList = () => setView("dm-list");
  const openNewDm = () => setView("new-dm");
  const openDmChat = (partnerId: string) => { setActiveDmPartner(partnerId); setView("dm-chat"); };

  /* --- header config --- */
  const headerTitle = view === "home" ? "Chat" : view === "ai" ? "Shift Buddy" : view === "dm-list" ? "Messages" : view === "new-dm" ? "New Message" : getStaffName(activeDmPartner!);
  const headerSubtitle = view === "ai" ? "Your scheduling sidekick 🩺" : view === "dm-chat" ? "🔒 End-to-end encrypted · 24h" : view === "dm-list" ? "Expires after 24h" : undefined;
  const showBack = view !== "home";

  return (
    <>
      {/* Floating button */}
      <AnimatePresence>
        {!open && (
          <motion.div initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50">
            <Button onClick={() => setOpen(true)} className="h-14 w-14 rounded-full shadow-lg bg-primary hover:bg-primary/90 text-primary-foreground relative" size="icon">
              <div className="relative">
                <MessageCircle className="w-6 h-6" />
              </div>
              {totalUnread > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full flex items-center justify-center">
                  {totalUnread > 9 ? "9+" : totalUnread}
                </span>
              )}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 w-[calc(100vw-2rem)] max-w-[400px]"
          >
            <div className="bg-card border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden" style={{ height: "min(560px, calc(100vh - 8rem))" }}>

              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 bg-primary text-primary-foreground rounded-t-2xl">
                <div className="flex items-center gap-2">
                  {showBack && (
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-primary-foreground hover:bg-primary-foreground/20" onClick={goHome}>
                      <ArrowLeft className="w-4 h-4" />
                    </Button>
                  )}
                  <div>
                    <h3 className="text-sm font-bold leading-none">{headerTitle}</h3>
                    {headerSubtitle && (
                      <p className="text-[10px] opacity-80 mt-0.5 flex items-center gap-1">
                        {view === "ai" ? null : <Clock className="w-2.5 h-2.5" />}
                        {headerSubtitle}
                      </p>
                    )}
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/20" onClick={() => { setOpen(false); }}>
                  <X className="w-4 h-4" />
                </Button>
              </div>

              {/* ====== HOME VIEW ====== */}
              {view === "home" && (
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {/* Shift Buddy card */}
                  <button onClick={openAi} className="w-full flex items-center gap-3 p-3.5 rounded-xl border border-border bg-muted/30 hover:bg-muted/60 transition-colors text-left">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Bot className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold">Shift Buddy</p>
                      <p className="text-xs text-muted-foreground truncate">AI scheduling assistant — ask anything</p>
                    </div>
                    {aiMessages.length > 0 && (
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {aiMessages.length} msgs
                      </span>
                    )}
                  </button>

                  {/* DM section */}
                  <div className="flex items-center justify-between px-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Direct Messages</p>
                    <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={openNewDm}>
                      <Users className="w-3 h-3" />
                      New
                    </Button>
                  </div>

                  {conversations.length === 0 ? (
                    <div className="text-center py-6 space-y-2">
                      <MessageSquare className="w-8 h-8 mx-auto text-muted-foreground/40" />
                      <p className="text-xs text-muted-foreground">No conversations yet</p>
                      <Button variant="outline" size="sm" onClick={openNewDm} className="text-xs">
                        Start a conversation
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      {conversations.map((conv) => (
                        <button
                          key={conv.partnerId}
                          onClick={() => openDmChat(conv.partnerId)}
                          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg hover:bg-muted transition-colors text-left"
                        >
                          <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center text-xs font-bold text-secondary shrink-0">
                            {getStaffInitials(conv.partnerId)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium truncate">{getStaffName(conv.partnerId)}</p>
                              <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                                {formatDistanceToNow(new Date(conv.lastMessage.created_at), { addSuffix: true })}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground truncate mt-0.5 flex items-center gap-1">
                              {isE2E(conv.lastMessage.message) && <Lock className="w-2.5 h-2.5 shrink-0" />}
                              {conv.lastMessage.sender_id === user?.id ? "You: " : ""}
                              {isE2E(conv.lastMessage.message) ? "Encrypted message" : conv.lastMessage.message}
                            </p>
                          </div>
                          {conv.unread > 0 && (
                            <span className="w-5 h-5 bg-secondary text-secondary-foreground text-[10px] font-bold rounded-full flex items-center justify-center shrink-0">
                              {conv.unread}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ====== AI VIEW ====== */}
              {view === "ai" && (
                <>
                  <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
                    {aiMessages.length === 0 && (
                      <div className="text-center py-6 space-y-4">
                        <div className="w-14 h-14 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                          <Stethoscope className="w-7 h-7 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">Hey there! 👋</p>
                          <p className="text-xs text-muted-foreground mt-1">Ask me anything about shifts, swaps, pay, or how to use ShiftMD!</p>
                        </div>
                        <div className="space-y-2">
                          {QUICK_PROMPTS.map((prompt) => (
                            <button key={prompt} onClick={() => sendAi(prompt)} className="block w-full text-left text-xs px-3 py-2 rounded-lg border border-border bg-muted/50 hover:bg-muted transition-colors text-foreground">
                              {prompt}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {aiMessages.map((msg, i) => (
                      <div key={i} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                        <div className={cn("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed", msg.role === "user" ? "bg-primary text-primary-foreground rounded-br-md" : "bg-muted text-foreground rounded-bl-md")}>
                          <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                        </div>
                      </div>
                    ))}
                    {aiLoading && aiMessages[aiMessages.length - 1]?.role !== "assistant" && (
                      <div className="flex justify-start">
                        <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-3">
                          <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                        </div>
                      </div>
                    )}
                  </div>
                  <form onSubmit={(e) => { e.preventDefault(); sendAi(aiInput); }} className="px-3 pb-3 pt-1">
                    <div className="flex items-center gap-2 border border-border rounded-xl bg-background px-3 py-1.5">
                      <input ref={inputRef} type="text" value={aiInput} onChange={(e) => setAiInput(e.target.value)} placeholder="Ask Shift Buddy..." className="flex-1 text-sm bg-transparent outline-none placeholder:text-muted-foreground" disabled={aiLoading} />
                      <Button type="submit" size="icon" className="h-8 w-8 shrink-0 rounded-lg" disabled={!aiInput.trim() || aiLoading}>
                        <Send className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </form>
                </>
              )}

              {/* ====== NEW DM VIEW ====== */}
              {view === "new-dm" && (
                <div className="flex-1 overflow-y-auto p-3 space-y-1">
                  <p className="text-xs text-muted-foreground px-1 pb-2">Select a team member</p>
                  {messagableStaff.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-8">No team members available for messaging.</p>
                  ) : (
                    messagableStaff.map((s) => (
                      <button key={s.id} onClick={() => openDmChat(getStaffIdentifier(s))} className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg hover:bg-muted transition-colors text-left">
                        <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center text-xs font-bold text-secondary">{s.initials}</div>
                        <div>
                          <p className="text-sm font-medium">{s.name}</p>
                          <p className="text-[11px] text-muted-foreground">{s.role}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* ====== DM CHAT VIEW ====== */}
              {view === "dm-chat" && activeDmPartner && (
                <>
                  <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
                    <div className="flex items-center justify-center gap-1.5 py-2 px-3 mx-auto rounded-lg bg-muted/50 w-fit">
                      <Lock className="w-3 h-3 text-muted-foreground" />
                      <p className="text-[10px] text-muted-foreground text-center">Messages are end-to-end encrypted and disappear after 24 hours</p>
                    </div>
                    {dmChatMessages.length === 0 && (
                      <p className="text-xs text-muted-foreground text-center py-6">No messages yet. Say hello! 👋</p>
                    )}
                    {dmChatMessages.map((msg) => (
                      <div key={msg.id} className={cn("flex", msg.sender_id === user?.id ? "justify-end" : "justify-start")}>
                        <div className={cn("max-w-[80%] rounded-2xl px-3.5 py-2 text-sm", msg.sender_id === user?.id ? "bg-secondary text-secondary-foreground rounded-br-md" : "bg-muted text-foreground rounded-bl-md")}>
                          <p className="whitespace-pre-wrap break-words">{getDisplayMessage(msg)}</p>
                          <p className={cn("text-[9px] mt-1 flex items-center gap-1", msg.sender_id === user?.id ? "text-secondary-foreground/60" : "text-muted-foreground")}>
                            {isE2E(msg.message) && <Lock className="w-2 h-2" />}
                            {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleSendDm} className="px-3 pb-3 pt-1">
                    <div className="flex items-center gap-2 border border-border rounded-xl bg-background px-3 py-1.5">
                      <input ref={inputRef} type="text" value={dmInput} onChange={(e) => setDmInput(e.target.value)} placeholder="Type a message..." className="flex-1 text-sm bg-transparent outline-none placeholder:text-muted-foreground" disabled={sendDm.isPending} />
                      <Button type="submit" size="icon" className="h-8 w-8 shrink-0 rounded-lg" disabled={!dmInput.trim() || sendDm.isPending}>
                        <Send className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default UnifiedChatPanel;
