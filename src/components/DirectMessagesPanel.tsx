import { useState, useRef, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, X, Send, ArrowLeft, Clock, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useConversations, useSendMessage, getConversationList, type DirectMessage } from "@/hooks/useDirectMessages";
import { useStaffMembers } from "@/hooks/useStaffMembers";
import { formatDistanceToNow } from "date-fns";

const DirectMessagesPanel = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [activeChat, setActiveChat] = useState<string | null>(null); // partner user_id
  const [input, setInput] = useState("");
  const [showNewChat, setShowNewChat] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: allMessages = [] } = useConversations();
  const { data: staff = [] } = useStaffMembers();
  const sendMutation = useSendMessage();

  const conversations = useMemo(
    () => (user?.id ? getConversationList(allMessages, user.id) : []),
    [allMessages, user?.id]
  );

  const chatMessages = useMemo(
    () =>
      activeChat
        ? allMessages.filter(
            (m) =>
              (m.sender_id === activeChat && m.recipient_id === user?.id) ||
              (m.sender_id === user?.id && m.recipient_id === activeChat)
          )
        : [],
    [allMessages, activeChat, user?.id]
  );

  const getStaffName = (userId: string) => {
    const s = staff.find((s) => s.userId === userId);
    return s?.name || "Unknown";
  };

  const getStaffInitials = (userId: string) => {
    const s = staff.find((s) => s.userId === userId);
    return s?.initials || "?";
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages]);

  useEffect(() => {
    if ((activeChat || showNewChat) && inputRef.current) {
      inputRef.current.focus();
    }
  }, [activeChat, showNewChat]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeChat || sendMutation.isPending) return;
    await sendMutation.mutateAsync({ recipientId: activeChat, message: input.trim() });
    setInput("");
  };

  const startNewChat = (userId: string) => {
    setActiveChat(userId);
    setShowNewChat(false);
  };

  // Staff members who have a linked user_id (can receive messages)
  const messagableStaff = staff.filter((s) => s.userId && s.userId !== user?.id);

  const totalUnread = conversations.reduce((sum, c) => sum + c.unread, 0);

  return (
    <>
      {/* Floating button */}
      <AnimatePresence>
        {!open && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="fixed bottom-20 md:bottom-6 right-20 md:right-24 z-50"
          >
            <Button
              onClick={() => setOpen(true)}
              className="h-12 w-12 rounded-full shadow-lg bg-secondary hover:bg-secondary/90 text-secondary-foreground relative"
              size="icon"
            >
              <MessageSquare className="w-5 h-5" />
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
            className="fixed bottom-20 md:bottom-6 right-20 md:right-24 z-50 w-[calc(100vw-2rem)] max-w-[380px]"
          >
            <div
              className="bg-card border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden"
              style={{ height: "min(520px, calc(100vh - 8rem))" }}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 bg-secondary text-secondary-foreground rounded-t-2xl">
                <div className="flex items-center gap-2.5">
                  {(activeChat || showNewChat) && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-secondary-foreground hover:bg-secondary-foreground/20"
                      onClick={() => { setActiveChat(null); setShowNewChat(false); }}
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </Button>
                  )}
                  <div>
                    <h3 className="text-sm font-bold leading-none">
                      {showNewChat
                        ? "New Message"
                        : activeChat
                          ? getStaffName(activeChat)
                          : "Messages"}
                    </h3>
                    {!activeChat && !showNewChat && (
                      <div className="flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3 opacity-70" />
                        <p className="text-[10px] opacity-80">Messages expire after 24h</p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {!activeChat && !showNewChat && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-secondary-foreground hover:bg-secondary-foreground/20"
                      onClick={() => setShowNewChat(true)}
                      title="New message"
                    >
                      <Users className="w-4 h-4" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-secondary-foreground hover:bg-secondary-foreground/20"
                    onClick={() => { setOpen(false); setActiveChat(null); setShowNewChat(false); }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto">
                {/* New chat: pick a person */}
                {showNewChat && (
                  <div className="p-3 space-y-1">
                    <p className="text-xs text-muted-foreground px-1 pb-2">Select a team member</p>
                    {messagableStaff.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-8">No team members available for messaging.</p>
                    ) : (
                      messagableStaff.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => startNewChat(s.userId!)}
                          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg hover:bg-muted transition-colors text-left"
                        >
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                            {s.initials}
                          </div>
                          <div>
                            <p className="text-sm font-medium">{s.name}</p>
                            <p className="text-[11px] text-muted-foreground">{s.role}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}

                {/* Conversation list */}
                {!activeChat && !showNewChat && (
                  <div className="p-2">
                    {conversations.length === 0 ? (
                      <div className="text-center py-10 space-y-3">
                        <div className="w-12 h-12 mx-auto rounded-full bg-secondary/10 flex items-center justify-center">
                          <MessageSquare className="w-6 h-6 text-secondary" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">No messages yet</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Start a conversation with a team member
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowNewChat(true)}
                          className="mt-2"
                        >
                          <Users className="w-3.5 h-3.5 mr-1.5" />
                          New Message
                        </Button>
                      </div>
                    ) : (
                      conversations.map((conv) => (
                        <button
                          key={conv.partnerId}
                          onClick={() => setActiveChat(conv.partnerId)}
                          className="flex items-center gap-3 w-full px-3 py-3 rounded-lg hover:bg-muted transition-colors text-left"
                        >
                          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                            {getStaffInitials(conv.partnerId)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium truncate">{getStaffName(conv.partnerId)}</p>
                              <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                                {formatDistanceToNow(new Date(conv.lastMessage.created_at), { addSuffix: true })}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground truncate mt-0.5">
                              {conv.lastMessage.sender_id === user?.id ? "You: " : ""}
                              {conv.lastMessage.message}
                            </p>
                          </div>
                          {conv.unread > 0 && (
                            <span className="w-5 h-5 bg-secondary text-secondary-foreground text-[10px] font-bold rounded-full flex items-center justify-center shrink-0">
                              {conv.unread}
                            </span>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                )}

                {/* Active chat */}
                {activeChat && !showNewChat && (
                  <div ref={scrollRef} className="px-4 py-3 space-y-2 overflow-y-auto h-full">
                    {chatMessages.length === 0 && (
                      <p className="text-xs text-muted-foreground text-center py-8">
                        No messages yet. Say hello! 👋
                      </p>
                    )}
                    {chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={cn("flex", msg.sender_id === user?.id ? "justify-end" : "justify-start")}
                      >
                        <div
                          className={cn(
                            "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm",
                            msg.sender_id === user?.id
                              ? "bg-secondary text-secondary-foreground rounded-br-md"
                              : "bg-muted text-foreground rounded-bl-md"
                          )}
                        >
                          <p className="whitespace-pre-wrap break-words">{msg.message}</p>
                          <p className={cn(
                            "text-[9px] mt-1",
                            msg.sender_id === user?.id ? "text-secondary-foreground/60" : "text-muted-foreground"
                          )}>
                            {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Input (only when in a chat) */}
              {activeChat && !showNewChat && (
                <form onSubmit={handleSend} className="px-3 pb-3 pt-1">
                  <div className="flex items-center gap-2 border border-border rounded-xl bg-background px-3 py-1.5">
                    <input
                      ref={inputRef}
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1 text-sm bg-transparent outline-none placeholder:text-muted-foreground"
                      disabled={sendMutation.isPending}
                    />
                    <Button
                      type="submit"
                      size="icon"
                      className="h-8 w-8 shrink-0 rounded-lg"
                      disabled={!input.trim() || sendMutation.isPending}
                    >
                      <Send className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default DirectMessagesPanel;
