import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "./useOrganization";
import { supabase } from "@/integrations/supabase/client";
import {
  leaveRequests as mockLeaves,
  type LeaveRequest,
  type LeaveType,
} from "@/lib/mockData";

/** Map a DB row to the app's LeaveRequest shape */
function mapDbLeave(row: any): LeaveRequest {
  return {
    id: row.id,
    staffId: row.staff_member_id,
    staffName: row.staff_member?.name ?? "Unknown",
    leaveType: row.leave_type as LeaveType,
    startDay: row.start_day,
    endDay: row.end_day,
    status: row.status as "approved" | "pending" | "denied",
  };
}

export function useLeaveRequests(month?: number, year?: number) {
  const { isDemo } = useAuth();
  const { data: orgInfo } = useOrganization();

  return useQuery({
    queryKey: ["leave-requests", orgInfo?.organizationId, month, year],
    queryFn: async (): Promise<LeaveRequest[]> => {
      if (isDemo) return mockLeaves;
      if (!orgInfo?.organizationId) return [];

      let query = supabase
        .from("leave_requests")
        .select("*, staff_member:staff_members!leave_requests_staff_member_id_fkey(id, name)")
        .eq("organization_id", orgInfo.organizationId)
        .order("created_at", { ascending: false });

      if (month !== undefined) query = query.eq("month", month);
      if (year !== undefined) query = query.eq("year", year);

      const { data, error } = await query;
      if (error) throw error;
      return (data || []).map(mapDbLeave);
    },
    enabled: isDemo || !!orgInfo?.organizationId,
    staleTime: 15_000,
  });
}

export function useCreateLeaveRequest() {
  const queryClient = useQueryClient();
  const { data: orgInfo } = useOrganization();

  return useMutation({
    mutationFn: async (input: {
      staffMemberId: string;
      leaveType: LeaveType;
      startDay: number;
      endDay: number;
      month: number;
      year: number;
      reason?: string;
    }) => {
      if (!orgInfo?.organizationId) throw new Error("No organization found");

      const { error } = await supabase.from("leave_requests").insert({
        organization_id: orgInfo.organizationId,
        staff_member_id: input.staffMemberId,
        leave_type: input.leaveType,
        start_day: input.startDay,
        end_day: input.endDay,
        month: input.month,
        year: input.year,
        reason: input.reason ?? null,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leave-requests"] });
    },
  });
}

export function useUpdateLeaveStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      leaveId,
      status,
      reviewedById,
    }: {
      leaveId: string;
      status: "approved" | "denied";
      reviewedById?: string;
    }) => {
      const { error } = await supabase
        .from("leave_requests")
        .update({
          status,
          reviewed_by: reviewedById ?? null,
          reviewed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", leaveId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leave-requests"] });
    },
  });
}
