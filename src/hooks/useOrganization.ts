import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export interface UserOrgInfo {
  organizationId: string | null;
  organizationName: string | null;
  role: "admin" | "provider" | null;
}

export function useOrganization() {
  const { user, isDemo } = useAuth();

  return useQuery({
    queryKey: ["user-organization", user?.id],
    queryFn: async (): Promise<UserOrgInfo> => {
      if (!user || isDemo) {
        return { organizationId: null, organizationName: null, role: null };
      }

      // Get user's role + org
      const { data: roleData, error: roleError } = await supabase
        .from("user_roles")
        .select("role, organization_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();

      if (roleError || !roleData) {
        return { organizationId: null, organizationName: null, role: null };
      }

      // Get org name
      const { data: orgData } = await supabase
        .from("organizations")
        .select("name")
        .eq("id", roleData.organization_id)
        .maybeSingle();

      return {
        organizationId: roleData.organization_id,
        organizationName: orgData?.name ?? null,
        role: roleData.role as "admin" | "provider",
      };
    },
    enabled: !!user && !isDemo,
    staleTime: 5 * 60 * 1000,
  });
}
