import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface StaffProfile {
  user_id: string;
  display_name: string | null;
  position: string | null;
  employment_type: string | null;
  phone_number: string | null;
  preferred_contact: string | null;
  avatar_url: string | null;
  hobbies: string | null;
}

/**
 * Fetches profile data for a list of user_ids (staff members linked to auth users).
 * Returns a map keyed by user_id.
 */
export function useStaffProfiles(userIds: (string | null)[]) {
  const validIds = userIds.filter(Boolean) as string[];

  return useQuery({
    queryKey: ["staff-profiles", validIds.sort().join(",")],
    queryFn: async (): Promise<Map<string, StaffProfile>> => {
      if (validIds.length === 0) return new Map();

      const { data, error } = await supabase
        .from("profiles")
        .select("user_id, display_name, phone_number")
        .in("user_id", validIds);

      // profiles table has new columns but types.ts may not reflect them yet
      // We'll query with a raw select to get all fields
      const { data: fullData, error: fullError } = await supabase
        .from("profiles")
        .select("*")
        .in("user_id", validIds);

      if (fullError) throw fullError;

      const map = new Map<string, StaffProfile>();
      (fullData || []).forEach((row: any) => {
        map.set(row.user_id, {
          user_id: row.user_id,
          display_name: row.display_name,
          position: row.position || null,
          employment_type: row.employment_type || null,
          phone_number: row.phone_number || null,
          preferred_contact: row.preferred_contact || null,
          avatar_url: row.avatar_url || null,
          hobbies: row.hobbies || null,
        });
      });
      return map;
    },
    enabled: validIds.length > 0,
    staleTime: 60_000,
  });
}
