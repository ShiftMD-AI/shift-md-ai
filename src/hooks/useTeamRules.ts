import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useOrganization } from "./useOrganization";
import { useAuth } from "@/contexts/AuthContext";

export interface TeamRule {
  id: string;
  name: string;
  description: string;
  active: boolean;
  badgeLabel: string | null;
  badgeColor: string | null;
  appliesToSchedule: boolean;
  sortOrder: number;
}

export function useTeamRules() {
  const { data: org } = useOrganization();
  const { isDemo } = useAuth();

  return useQuery({
    queryKey: ["team-rules", org?.organizationId],
    queryFn: async (): Promise<TeamRule[]> => {
      if (!org?.organizationId || isDemo) return [];

      const { data, error } = await (supabase as any)
        .from("team_rules")
        .select("*")
        .eq("organization_id", org.organizationId)
        .order("sort_order", { ascending: true });

      if (error) throw error;
      return (data || []).map((r: any) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        active: r.active,
        badgeLabel: r.badge_label,
        badgeColor: r.badge_color,
        appliesToSchedule: r.applies_to_schedule,
        sortOrder: r.sort_order,
      }));
    },
    enabled: !!org?.organizationId && !isDemo,
  });
}

export function useCreateTeamRule() {
  const qc = useQueryClient();
  const { data: org } = useOrganization();

  return useMutation({
    mutationFn: async (rule: Omit<TeamRule, "id" | "sortOrder">) => {
      if (!org?.organizationId) throw new Error("No organization found. Please complete onboarding first.");
      const { error } = await (supabase as any).from("team_rules").insert({
        organization_id: org.organizationId,
        name: rule.name,
        description: rule.description,
        active: rule.active,
        badge_label: rule.badgeLabel,
        badge_color: rule.badgeColor,
        applies_to_schedule: rule.appliesToSchedule,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team-rules"] }),
  });
}

export function useUpdateTeamRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...patch }: Partial<TeamRule> & { id: string }) => {
      const update: any = {};
      if (patch.name !== undefined) update.name = patch.name;
      if (patch.description !== undefined) update.description = patch.description;
      if (patch.active !== undefined) update.active = patch.active;
      if (patch.badgeLabel !== undefined) update.badge_label = patch.badgeLabel;
      if (patch.badgeColor !== undefined) update.badge_color = patch.badgeColor;
      if (patch.appliesToSchedule !== undefined) update.applies_to_schedule = patch.appliesToSchedule;
      const { error } = await (supabase as any).from("team_rules").update(update).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team-rules"] }),
  });
}

export function useDeleteTeamRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("team_rules").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team-rules"] }),
  });
}
