import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "./useOrganization";
import { supabase } from "@/integrations/supabase/client";
import {
  swapRequests as mockSwaps,
  type SwapRequest,
  type SwapStatus,
  type SwapShift,
  type Role,
} from "@/lib/mockData";

/** Map a DB row (with joined staff data) to the app's SwapRequest shape */
function mapDbSwap(row: any): SwapRequest {
  return {
    id: row.id,
    proposerId: row.proposer_id,
    proposerName: row.proposer?.name ?? "Unknown",
    proposerRole: (row.proposer?.role ?? "MD") as Role,
    recipientId: row.recipient_id ?? undefined,
    recipientName: row.recipient?.name ?? undefined,
    recipientRole: row.recipient?.role as Role | undefined,
    offering: { date: row.offering_date, shift: row.offering_shift },
    requesting: row.requesting_date
      ? { date: row.requesting_date, shift: row.requesting_shift! }
      : undefined,
    counterOffer: row.counter_date
      ? { date: row.counter_date, shift: row.counter_shift! }
      : undefined,
    reason: row.reason,
    status: row.status as SwapStatus,
    createdAt: new Date(row.created_at).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    agreedAt: row.agreed_at
      ? new Date(row.agreed_at).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })
      : undefined,
    adminNote: row.admin_note ?? undefined,
  };
}

export function useShiftSwaps() {
  const { isDemo } = useAuth();
  const { data: orgInfo } = useOrganization();

  return useQuery({
    queryKey: ["shift-swaps", orgInfo?.organizationId],
    queryFn: async (): Promise<SwapRequest[]> => {
      if (isDemo) return mockSwaps;
      if (!orgInfo?.organizationId) return [];

      const { data, error } = await supabase
        .from("shift_swaps")
        .select(
          "*, proposer:staff_members!shift_swaps_proposer_id_fkey(id, name, role), recipient:staff_members!shift_swaps_recipient_id_fkey(id, name, role)"
        )
        .eq("organization_id", orgInfo.organizationId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []).map(mapDbSwap);
    },
    enabled: isDemo || !!orgInfo?.organizationId,
    staleTime: 15_000,
  });
}

export function useUpdateSwapStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      swapId,
      status,
      updates,
    }: {
      swapId: string;
      status: SwapStatus;
      updates?: Record<string, any>;
    }) => {
      const { error } = await supabase
        .from("shift_swaps")
        .update({
          status,
          updated_at: new Date().toISOString(),
          ...(status === "approved" || status === "denied"
            ? {}
            : {}),
          ...updates,
        })
        .eq("id", swapId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["shift-swaps"] });
    },
  });
}

export function useCreateSwap() {
  const queryClient = useQueryClient();
  const { data: orgInfo } = useOrganization();

  return useMutation({
    mutationFn: async (input: {
      proposerId: string;
      recipientId?: string;
      offering: SwapShift;
      requesting?: SwapShift;
      reason: string;
    }) => {
      if (!orgInfo?.organizationId) throw new Error("No organization found");

      const { error } = await supabase.from("shift_swaps").insert({
        organization_id: orgInfo.organizationId,
        proposer_id: input.proposerId,
        recipient_id: input.recipientId ?? null,
        offering_date: input.offering.date,
        offering_shift: input.offering.shift,
        requesting_date: input.requesting?.date ?? null,
        requesting_shift: input.requesting?.shift ?? null,
        reason: input.reason,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["shift-swaps"] });
    },
  });
}
