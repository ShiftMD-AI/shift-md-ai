import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export function useSuperAdmin() {
  const { user } = useAuth();

  const { data: isSuperAdmin = false, isLoading } = useQuery({
    queryKey: ["is-super-admin", user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase.rpc("is_super_admin", {
        _user_id: user.id,
      });
      if (error) return false;
      return !!data;
    },
    enabled: !!user,
    staleTime: 10 * 60 * 1000,
  });

  return { isSuperAdmin, isLoading };
}
