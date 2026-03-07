import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "./useOrganization";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";

export interface DirectMessage {
  id: string;
  organization_id: string;
  sender_id: string;
  recipient_id: string;
  message: string;
  created_at: string;
}

export function useConversations() {
  const { user } = useAuth();
  const { data: orgInfo } = useOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["direct-messages", user?.id],
    queryFn: async (): Promise<DirectMessage[]> => {
      if (!user?.id || !orgInfo?.organizationId) return [];
      const { data, error } = await supabase
        .from("direct_messages")
        .select("*")
        .eq("organization_id", orgInfo.organizationId)
        .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []) as DirectMessage[];
    },
    enabled: !!user?.id && !!orgInfo?.organizationId,
    staleTime: 5_000,
  });

  // Realtime subscription
  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel("dm-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "direct_messages" },
        () => {
          queryClient.invalidateQueries({ queryKey: ["direct-messages", user.id] });
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id, queryClient]);

  return query;
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: orgInfo } = useOrganization();

  return useMutation({
    mutationFn: async ({ recipientId, message }: { recipientId: string; message: string }) => {
      if (!user?.id || !orgInfo?.organizationId) throw new Error("Not authenticated");
      const { data, error } = await supabase
        .from("direct_messages")
        .insert({
          organization_id: orgInfo.organizationId,
          sender_id: user.id,
          recipient_id: recipientId,
          message,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["direct-messages"] });
    },
  });
}

/** Get unique conversation partners with latest message */
export function getConversationList(messages: DirectMessage[], myUserId: string) {
  const convMap = new Map<string, { partnerId: string; lastMessage: DirectMessage; unread: number }>();
  
  for (const msg of messages) {
    const partnerId = msg.sender_id === myUserId ? msg.recipient_id : msg.sender_id;
    const existing = convMap.get(partnerId);
    if (!existing || new Date(msg.created_at) > new Date(existing.lastMessage.created_at)) {
      convMap.set(partnerId, {
        partnerId,
        lastMessage: msg,
        unread: (existing?.unread || 0) + (msg.sender_id !== myUserId ? 1 : 0),
      });
    } else if (msg.sender_id !== myUserId) {
      existing.unread += 1;
    }
  }
  
  return Array.from(convMap.values()).sort(
    (a, b) => new Date(b.lastMessage.created_at).getTime() - new Date(a.lastMessage.created_at).getTime()
  );
}
