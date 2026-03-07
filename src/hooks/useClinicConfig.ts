import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useOrganization } from "./useOrganization";
import { useAuth } from "@/contexts/AuthContext";

export interface ShiftConfig {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  color: string;
  isOnCall: boolean;
}

export interface CoverageRule {
  shiftId: string;
  shiftName: string;
  weekdayMin: number;
  weekendMin: number;
}

export interface PayPeriodConfig {
  cadence: string;
  startDate: string;
}

export interface ClinicInfo {
  name: string;
  city: string;
  state: string;
  locations: string;
  phone: string;
  logo: string | null;
}

type ConfigType = "shifts" | "coverage" | "pay_period" | "clinic_info" | "shift_rules" | "avail_priority";

function useClinicConfigQuery<T>(configType: ConfigType, fallback: T) {
  const { data: org } = useOrganization();
  const { isDemo } = useAuth();

  return useQuery({
    queryKey: ["clinic-config", org?.organizationId, configType],
    queryFn: async (): Promise<T> => {
      if (!org?.organizationId || isDemo) return fallback;

      const { data, error } = await (supabase as any)
        .from("clinic_config")
        .select("config")
        .eq("organization_id", org.organizationId)
        .eq("config_type", configType)
        .single();

      if (error || !data) return fallback;
      try {
        return JSON.parse(data.config) as T;
      } catch {
        return fallback;
      }
    },
    enabled: !!org?.organizationId && !isDemo,
  });
}

export function useShiftConfigs() {
  return useClinicConfigQuery<ShiftConfig[]>("shifts", []);
}

export function useCoverageRules() {
  return useClinicConfigQuery<CoverageRule[]>("coverage", []);
}

export function useCoverageConfig() {
  return useClinicConfigQuery<Record<string, { shift: string; min: number }[]>>("coverage", {});
}

export function usePayPeriodConfig() {
  return useClinicConfigQuery<PayPeriodConfig>("pay_period", { cadence: "biweekly", startDate: "" });
}

export function useClinicInfo() {
  return useClinicConfigQuery<ClinicInfo>("clinic_info", { name: "", city: "", state: "", locations: "1", phone: "", logo: null });
}

export function useShiftRulesConfig() {
  return useClinicConfigQuery<Record<string, any>>("shift_rules", {});
}

export function useAvailPriorityConfig() {
  return useClinicConfigQuery<Record<string, any>>("avail_priority", {});
}

export function useSaveClinicConfig() {
  const qc = useQueryClient();
  const { data: org } = useOrganization();

  return useMutation({
    mutationFn: async ({ configType, config }: { configType: ConfigType; config: any }) => {
      if (!org?.organizationId) throw new Error("No org");

      // Upsert: delete then insert (clinic_config may not have upsert-friendly constraints)
      await (supabase as any)
        .from("clinic_config")
        .delete()
        .eq("organization_id", org.organizationId)
        .eq("config_type", configType);

      const { error } = await (supabase as any).from("clinic_config").insert({
        organization_id: org.organizationId,
        config_type: configType,
        config: JSON.stringify(config),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["clinic-config"] });
    },
  });
}
