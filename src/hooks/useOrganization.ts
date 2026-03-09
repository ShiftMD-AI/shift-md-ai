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

  // Check for super admin impersonation
  const impersonateOrgId = typeof window !== "undefined"
    ? sessionStorage.getItem("sa_impersonate_org")
    : null;

  return useQuery({
    queryKey: ["user-organization", user?.id, impersonateOrgId],
    queryFn: async (): Promise<UserOrgInfo> => {
      if (!user || isDemo) {
        return { organizationId: null, organizationName: null, role: null };
      }

      // If super admin is impersonating, use that org
      if (impersonateOrgId) {
        const { data: isSA } = await supabase.rpc("is_super_admin", { _user_id: user.id });
        if (isSA) {
          const { data: orgData } = await supabase
            .from("organizations")
            .select("name")
            .eq("id", impersonateOrgId)
            .maybeSingle();

          return {
            organizationId: impersonateOrgId,
            organizationName: orgData?.name ?? null,
            role: "admin", // Super admin gets admin role in impersonated org
          };
        }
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
