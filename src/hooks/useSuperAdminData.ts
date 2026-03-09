import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useAllOrganizations() {
  return useQuery({
    queryKey: ["super-admin-orgs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("organizations")
        .select("id, name, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
}

export function useAllStaffMembers() {
  return useQuery({
    queryKey: ["super-admin-staff"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("staff_members")
        .select("id, name, email, organization_id, role, employment_type, is_active, locations, created_at");
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
}

export function useAllProfiles() {
  return useQuery({
    queryKey: ["super-admin-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("user_id, display_name, subscription_status, plan_tier, trial_ends_at, trial_started_at, created_at, is_demo");
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
}

export function useAllAiUsage() {
  return useQuery({
    queryKey: ["super-admin-ai-usage"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_usage_logs")
        .select("*")
        .order("year", { ascending: false })
        .order("month", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
}

export function useAllAddons() {
  return useQuery({
    queryKey: ["super-admin-addons"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subscription_addons")
        .select("*");
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
}

export function useAllScheduleAssignments() {
  return useQuery({
    queryKey: ["super-admin-assignments-count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("schedule_assignments")
        .select("*", { count: "exact", head: true });
      if (error) throw error;
      return count ?? 0;
    },
    staleTime: 60_000,
  });
}

export function useAllSwaps() {
  return useQuery({
    queryKey: ["super-admin-swaps"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shift_swaps")
        .select("id, status, organization_id, created_at");
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
}

export function useSuperAdminList() {
  return useQuery({
    queryKey: ["super-admin-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("super_admins")
        .select("*");
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
}
