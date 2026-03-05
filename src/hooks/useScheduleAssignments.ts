import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "./useOrganization";
import { supabase } from "@/integrations/supabase/client";
import {
  buildMockSchedule,
  type ShiftAssignment,
  type ShiftType,
} from "@/lib/mockData";
import { useStaffMembers } from "./useStaffMembers";

type ScheduleMap = Record<string, ShiftAssignment[]>;

export function useScheduleAssignments(month: number, year: number) {
  const { isDemo } = useAuth();
  const { data: orgInfo } = useOrganization();
  const { data: staffMembers } = useStaffMembers();

  return useQuery({
    queryKey: ["schedule-assignments", orgInfo?.organizationId, month, year],
    queryFn: async (): Promise<ScheduleMap> => {
      if (isDemo) return buildMockSchedule();

      if (!orgInfo?.organizationId) return {};

      const { data, error } = await supabase
        .from("schedule_assignments")
        .select("*, staff_member:staff_members(id, name, role)")
        .eq("organization_id", orgInfo.organizationId)
        .eq("month", month)
        .eq("year", year);

      if (error) throw error;

      const schedule: ScheduleMap = {};
      for (const row of data || []) {
        const key = `${row.day}-${row.shift}`;
        if (!schedule[key]) schedule[key] = [];
        const staff = row.staff_member as any;
        if (staff) {
          schedule[key].push({
            staffId: staff.id,
            staffName: staff.name,
            role: staff.role,
          });
        }
      }
      return schedule;
    },
    enabled: isDemo || !!orgInfo?.organizationId,
    staleTime: 30_000,
  });
}

export function useSaveSchedule() {
  const queryClient = useQueryClient();
  const { data: orgInfo } = useOrganization();

  return useMutation({
    mutationFn: async ({
      schedule,
      month,
      year,
      isDraft,
    }: {
      schedule: ScheduleMap;
      month: number;
      year: number;
      isDraft: boolean;
    }) => {
      if (!orgInfo?.organizationId) throw new Error("No organization found");

      // Delete existing assignments for this month
      const { error: deleteError } = await supabase
        .from("schedule_assignments")
        .delete()
        .eq("organization_id", orgInfo.organizationId)
        .eq("month", month)
        .eq("year", year);

      if (deleteError) throw deleteError;

      // Build rows from schedule map
      const rows: any[] = [];
      for (const [key, assignments] of Object.entries(schedule)) {
        const [dayStr, ...shiftParts] = key.split("-");
        const day = parseInt(dayStr);
        const shift = shiftParts.join("-");
        for (const a of assignments) {
          rows.push({
            organization_id: orgInfo.organizationId,
            staff_member_id: a.staffId,
            month,
            year,
            day,
            shift,
            is_draft: isDraft,
          });
        }
      }

      if (rows.length > 0) {
        // Insert in batches of 500
        for (let i = 0; i < rows.length; i += 500) {
          const batch = rows.slice(i, i + 500);
          const { error } = await supabase
            .from("schedule_assignments")
            .insert(batch);
          if (error) throw error;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schedule-assignments"] });
    },
  });
}

export function useAssignStaff() {
  const queryClient = useQueryClient();
  const { data: orgInfo } = useOrganization();

  return useMutation({
    mutationFn: async ({
      staffMemberId,
      month,
      year,
      day,
      shift,
    }: {
      staffMemberId: string;
      month: number;
      year: number;
      day: number;
      shift: string;
    }) => {
      if (!orgInfo?.organizationId) throw new Error("No organization found");

      const { error } = await supabase.from("schedule_assignments").insert({
        organization_id: orgInfo.organizationId,
        staff_member_id: staffMemberId,
        month,
        year,
        day,
        shift,
        is_draft: true,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schedule-assignments"] });
    },
  });
}
