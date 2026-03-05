import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, X, Send, Stethoscope, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import {
  staffMembers, buildMockSchedule, shiftTypes, dayNames, getDayOfWeek,
  tradingBlock, leaveRequests,
  type ShiftType,
} from "@/lib/mockData";

type Msg = { role: "user" | "assistant"; content: string };

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/provider-chat`;

const SELF_ID = "1";

const QUICK_PROMPTS = [
  "Who am I working with today?",
  "What shifts do I have this week?",
  "Are there any open shifts I can pick up?",
];

// Build a text summary of the schedule for AI context
function buildScheduleContext(schedule: Record<string, ShiftAssignment[]>): string {
  const today = new Date();
  const currentDay = today.getDate();
  const selfStaff = staffMembers.find((s) => s.id === SELF_ID);
  if (!selfStaff) return "";

  const shiftLabel = (s: ShiftType) =>
    s === "Morning" ? "Morning (8a-4p)" : s === "Mid" ? "Mid (12p-12a)" : s === "Evening" ? "Evening (4p-12a)" : "On-Call (10p-6a)";

  const lines: string[] = [];
  lines.push(`Current provider: ${selfStaff.name} (${selfStaff.role}, ${selfStaff.type === "FT" ? "Full-Time" : "Part-Time"})`);
  lines.push(`Today is March ${currentDay}, 2026 (${dayNames[getDayOfWeek(currentDay)]})`);
  lines.push("");

  // Today's schedule
  lines.push("=== TODAY'S SCHEDULE ===");
  for (const shift of shiftTypes) {
    const key = `${currentDay}-${shift}`;
    const assignments = schedule[key] || [];
    const names = assignments.map((a) => `${a.staffName} (${a.role})`).join(", ");
    const isSelfOnShift = assignments.some((a) => a.staffId === SELF_ID);
    lines.push(`${shiftLabel(shift)}: ${names || "OPEN"}${isSelfOnShift ? " ← YOU" : ""}`);
  }
  lines.push("");

  // This week's schedule for the provider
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
    if (myShifts.length > 0) {
      lines.push(`${dow} Mar ${d}: ${myShifts.join("; ")}`);
    } else {
      lines.push(`${dow} Mar ${d}: OFF`);
    }
  }
  lines.push("");

  // Open shifts (understaffed)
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
  if (openShifts.length > 0) {
    lines.push("=== OPEN SHIFTS (next 2 weeks) ===");
    lines.push(...openShifts);
    lines.push("");
  }

  // Trading block
  if (tradingBlock.length > 0) {
    lines.push("=== SHIFTS ON TRADE BLOCK ===");
    for (const item of tradingBlock) {
      const shiftsDesc = item.shifts.map((s) => `Mar ${s.day} ${s.shift}`).join(", ");
      lines.push(`${item.staffName}: ${shiftsDesc} — "${item.note}"`);
    }
    lines.push("");
  }

  // Leave requests
  if (leaveRequests.length > 0) {
    lines.push("=== LEAVE REQUESTS ===");
    for (const lr of leaveRequests) {
      lines.push(`${lr.staffName}: ${lr.leaveType} Mar ${lr.startDay}-${lr.endDay} (${lr.status})`);
    }
    lines.push("");
  }

  // Provider's leave bank
  lines.push("=== YOUR LEAVE BANK ===");
  lines.push(`PTO: ${selfStaff.leaveBank.pto.total - selfStaff.leaveBank.pto.used} remaining (${selfStaff.leaveBank.pto.used}/${selfStaff.leaveBank.pto.total} used)`);
  lines.push(`Sick: ${selfStaff.leaveBank.sick.total - selfStaff.leaveBank.sick.used} remaining`);
  lines.push(`CME: ${selfStaff.leaveBank.cme.total - selfStaff.leaveBank.cme.used} remaining`);

  // All staff for reference
  lines.push("");
  lines.push("=== TEAM ROSTER ===");
  for (const s of staffMembers) {
    lines.push(`${s.name} — ${s.role}, ${s.type === "FT" ? "Full-Time" : "Part-Time"}, Seniority: ${s.seniority}yr`);
  }

  return lines.join("\n");
}

// Need to import ShiftAssignment type
import type { ShiftAssignment } from "@/lib/mockData";

const ShiftBuddyChat = () => {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Build schedule once and memoize
  const schedule = useMemo(() => buildMockSchedule(), []);
  const scheduleContext = useMemo(() => buildScheduleContext(schedule), [schedule]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  const streamChat = useCallback(async (allMessages: Msg[]) => {
    setIsLoading(true);
    let assistantSoFar = "";

    const upsertAssistant = (chunk: string) => {
      assistantSoFar += chunk;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
        }
        return [...prev, { role: "assistant", content: assistantSoFar }];
      });
    };

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: allMessages, scheduleContext }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Something went wrong" }));
        toast({ title: "Shift Buddy", description: err.error || "Something went wrong", variant: "destructive" });
        setIsLoading(false);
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
          if (jsonStr === "[DONE]") {
            streamDone = true;
            break;
          }

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) upsertAssistant(content);
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      // Final flush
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
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const send = async (text: string) => {
    if (!text.trim() || isLoading) return;
    const userMsg: Msg = { role: "user", content: text.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    await streamChat(newMessages);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    send(input);
  };

  return (
    <>
      {/* Floating button */}
      <AnimatePresence>
        {!open && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50"
          >
            <Button
              onClick={() => setOpen(true)}
              className="h-14 w-14 rounded-full shadow-lg bg-primary hover:bg-primary/90 text-primary-foreground"
              size="icon"
            >
              <div className="relative">
                <Stethoscope className="w-6 h-6" />
                <MessageCircle className="w-3.5 h-3.5 absolute -bottom-1 -right-1.5" />
              </div>
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 w-[calc(100vw-2rem)] max-w-[400px]"
          >
            <div className="bg-card border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden" style={{ height: "min(520px, calc(100vh - 8rem))" }}>
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 bg-primary text-primary-foreground rounded-t-2xl">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-primary-foreground/20 flex items-center justify-center">
                    <Stethoscope className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold leading-none">Shift Buddy</h3>
                    <p className="text-[10px] opacity-80 mt-0.5">Your scheduling sidekick 🩺</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/20"
                  onClick={() => setOpen(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              {/* Messages */}
              <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
                {messages.length === 0 && (
                  <div className="text-center py-6 space-y-4">
                    <div className="w-14 h-14 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                      <Stethoscope className="w-7 h-7 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">Hey there! 👋</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        I'm Shift Buddy, your scheduling sidekick. Ask me anything about shifts, swaps, pay, or how to use ShiftMD!
                      </p>
                    </div>
                    <div className="space-y-2">
                      {QUICK_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          onClick={() => send(prompt)}
                          className="block w-full text-left text-xs px-3 py-2 rounded-lg border border-border bg-muted/50 hover:bg-muted transition-colors text-foreground"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={cn(
                      "flex",
                      msg.role === "user" ? "justify-end" : "justify-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground rounded-br-md"
                          : "bg-muted text-foreground rounded-bl-md"
                      )}
                    >
                      <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    </div>
                  </div>
                ))}

                {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
                  <div className="flex justify-start">
                    <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-3">
                      <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                    </div>
                  </div>
                )}
              </div>

              {/* Input */}
              <form onSubmit={handleSubmit} className="px-3 pb-3 pt-1">
                <div className="flex items-center gap-2 border border-border rounded-xl bg-background px-3 py-1.5">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask Shift Buddy..."
                    className="flex-1 text-sm bg-transparent outline-none placeholder:text-muted-foreground"
                    disabled={isLoading}
                  />
                  <Button
                    type="submit"
                    size="icon"
                    className="h-8 w-8 shrink-0 rounded-lg"
                    disabled={!input.trim() || isLoading}
                  >
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ShiftBuddyChat;
