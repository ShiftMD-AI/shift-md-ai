import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "./useOrganization";
import { supabase } from "@/integrations/supabase/client";

export function useSchedulePreferences() {
  const { isDemo } = useAuth();
  const { data: orgInfo } = useOrganization();

  return useQuery({
    queryKey: ["schedule-preferences", orgInfo?.organizationId],
    queryFn: async () => {
      if (!orgInfo?.organizationId) return [];
      const { data, error } = await (supabase as any)
        .from("schedule_preferences")
        .select("*")
        .eq("organization_id", orgInfo.organizationId)
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
    enabled: !isDemo && !!orgInfo?.organizationId,
  });
}

export function useAddPreference() {
  const queryClient = useQueryClient();
  const { data: orgInfo } = useOrganization();

  return useMutation({
    mutationFn: async (pref: {
      preference_type: string;
      description: string;
      source: string;
      staff_member_id?: string;
      shift?: string;
      day_of_week?: number;
    }) => {
      if (!orgInfo?.organizationId) throw new Error("No organization");
      const { error } = await (supabase as any).from("schedule_preferences").upsert(
        {
          organization_id: orgInfo.organizationId,
          ...pref,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "organization_id,staff_member_id,shift,day_of_week,preference_type",
        }
      );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schedule-preferences"] });
    },
  });
}
