import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "./useOrganization";
import { supabase } from "@/integrations/supabase/client";
import {
  staffMembers as mockStaff,
  type StaffMember,
  type Role,
  type EmploymentType,
} from "@/lib/mockData";

/** Map a DB row to the app's StaffMember shape */
function mapDbStaff(row: any): StaffMember {
  return {
    id: row.id,
    name: row.name,
    role: row.role as Role,
    type: row.employment_type as EmploymentType,
    monthlyHours: row.monthly_hours,
    seniority: row.seniority,
    email: row.email,
    initials: row.initials,
    onCallEligible: row.on_call_eligible,
    rotationPattern: row.rotation_frequency
      ? {
          frequency: row.rotation_frequency,
          blockFridayBefore: row.block_friday_before,
          blockMondayTuesdayAfter: row.block_monday_tuesday_after,
        }
      : undefined,
    leaveBank: {
      pto: { total: row.pto_total, used: row.pto_used },
      sick: { total: row.sick_total, used: row.sick_used },
      cme: { total: row.cme_total, used: row.cme_used },
    },
    availabilityStatus: row.availability_status as "submitted" | "pending",
    submittedDate: row.submitted_date ?? undefined,
    userId: row.user_id ?? null,
    locations: row.locations ?? [],
  };
}

export function useStaffMembers() {
  const { isDemo } = useAuth();
  const { data: orgInfo } = useOrganization();

  return useQuery({
    queryKey: ["staff-members", orgInfo?.organizationId],
    queryFn: async (): Promise<StaffMember[]> => {
      if (isDemo) return mockStaff;

      if (!orgInfo?.organizationId) return [];

      const { data, error } = await supabase
        .from("staff_members")
        .select("*")
        .eq("organization_id", orgInfo.organizationId)
        .eq("is_active", true)
        .order("name");

      if (error) throw error;
      return (data || []).map(mapDbStaff);
    },
    enabled: isDemo || !!orgInfo?.organizationId,
    staleTime: 30_000,
  });
}

interface AddStaffInput {
  name: string;
  email: string;
  role: Role;
  employment_type: EmploymentType;
  monthly_hours?: number;
  seniority?: number;
  on_call_eligible?: boolean;
}

export function useAddStaffMember() {
  const queryClient = useQueryClient();
  const { data: orgInfo } = useOrganization();

  return useMutation({
    mutationFn: async (input: AddStaffInput) => {
      if (!orgInfo?.organizationId) throw new Error("No organization found");

      const initials = input.name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);

      const { data, error } = await supabase
        .from("staff_members")
        .insert({
          organization_id: orgInfo.organizationId,
          name: input.name,
          email: input.email,
          initials,
          role: input.role,
          employment_type: input.employment_type,
          monthly_hours: input.monthly_hours ?? 160,
          seniority: input.seniority ?? 1,
          on_call_eligible: input.on_call_eligible ?? false,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff-members"] });
    },
  });
}
