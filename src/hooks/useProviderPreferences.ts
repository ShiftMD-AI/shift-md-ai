import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

export type PreferenceType = "shift_time" | "days_off" | "max_consecutive" | "min_days_off" | "shift_type" | "coworker" | "other";
export type PreferencePriority = "strong" | "soft";

export interface ProviderPreference {
  id: string;
  user_id: string;
  preference_type: PreferenceType;
  label: string;
  value: Record<string, any>;
  is_static: boolean;
  applies_to_month: string | null;
  priority: PreferencePriority;
  added_by_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface PreferenceInput {
  preference_type: PreferenceType;
  label: string;
  value: Record<string, any>;
  is_static: boolean;
  applies_to_month?: string | null;
  priority: PreferencePriority;
}

export function useProviderPreferences(userId?: string) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const targetUserId = userId || user?.id;

  const query = useQuery({
    queryKey: ["provider-preferences", targetUserId],
    queryFn: async (): Promise<ProviderPreference[]> => {
      if (!targetUserId) return [];
      const { data, error } = await supabase
        .from("provider_preferences" as any)
        .select("*")
        .eq("user_id", targetUserId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as ProviderPreference[];
    },
    enabled: !!targetUserId,
    staleTime: 30_000,
  });

  const addPreference = useMutation({
    mutationFn: async (input: PreferenceInput) => {
      if (!targetUserId) throw new Error("No user");
      const isAdmin = userId && userId !== user?.id;
      const { error } = await supabase
        .from("provider_preferences" as any)
        .insert({
          user_id: targetUserId,
          preference_type: input.preference_type,
          label: input.label,
          value: input.value,
          is_static: input.is_static,
          applies_to_month: input.applies_to_month || null,
          priority: input.priority,
          added_by_admin: !!isAdmin,
        } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["provider-preferences", targetUserId] });
      toast({ title: "Preference Added", description: "Your scheduling preference has been saved." });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const updatePreference = useMutation({
    mutationFn: async ({ id, ...input }: PreferenceInput & { id: string }) => {
      const { error } = await supabase
        .from("provider_preferences" as any)
        .update({
          preference_type: input.preference_type,
          label: input.label,
          value: input.value,
          is_static: input.is_static,
          applies_to_month: input.applies_to_month || null,
          priority: input.priority,
          updated_at: new Date().toISOString(),
        } as any)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["provider-preferences", targetUserId] });
      toast({ title: "Preference Updated", description: "Your preference has been updated." });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const deletePreference = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("provider_preferences" as any)
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["provider-preferences", targetUserId] });
      toast({ title: "Preference Removed", description: "The preference has been deleted." });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return {
    preferences: query.data ?? [],
    loading: query.isLoading,
    addPreference,
    updatePreference,
    deletePreference,
  };
}

/** Format preferences as prompt context for AI schedule generation */
export function formatPreferencesForAI(
  providerName: string,
  preferences: ProviderPreference[],
  month: number,
  year: number
): string {
  const active = preferences.filter((p) => {
    if (p.is_static) return true;
    if (!p.applies_to_month) return false;
    const d = new Date(p.applies_to_month);
    return d.getMonth() + 1 === month && d.getFullYear() === year;
  });
  if (active.length === 0) return "";

  const lines = active.map((p) => {
    const priority = p.priority.toUpperCase();
    return `- ${priority}: ${p.label}`;
  });
  return `[${providerName}]:\n${lines.join("\n")}`;
}
