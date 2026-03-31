import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/hooks/useOrganization";
import { useToast } from "@/hooks/use-toast";

export type PublicationScope = "global" | "location" | "role" | "employment_type" | "individual";

export interface SchedulePublication {
  id: string;
  month: number;
  year: number;
  scopeType: PublicationScope;
  scopeValue: string | null;
  publishedBy: string | null;
  publishedAt: string;
}

// Hook for managing schedule publications (admin)
export function useSchedulePublications(month: number, year: number) {
  const { user } = useAuth();
  const { data: org } = useOrganization();
  const orgId = org?.organizationId;
  const { toast } = useToast();
  const [publications, setPublications] = useState<SchedulePublication[]>([]);
  const [loading, setLoading] = useState(true);

  // Helper: create notifications for all providers
  const createNotificationsForProviders = async (
    title: string,
    message: string,
    type: string,
    metadata: Record<string, any>
  ) => {
    try {
      // Get all profiles (providers)
      const { data: profiles, error } = await supabase
        .from("profiles")
        .select("user_id");
      if (error) throw error;
      if (!profiles || profiles.length === 0) return;

      const notifications = profiles
        .filter((p) => p.user_id !== user?.id) // Don't notify the admin who triggered this
        .map((p) => ({
          user_id: p.user_id,
          title,
          message,
          type,
          metadata,
        }));

      if (notifications.length > 0) {
        await (supabase as any).from("notifications").insert(notifications);
      }
    } catch (err) {
      console.error("Failed to create notifications:", err);
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("schedule_publications")
        .select("*")
        .eq("month", month)
        .eq("year", year);

      if (error) throw error;

      setPublications(
        (data || []).map((row: any) => ({
          id: row.id,
          month: row.month,
          year: row.year,
          scopeType: row.scope_type as PublicationScope,
          scopeValue: row.scope_value,
          publishedBy: row.published_by,
          publishedAt: row.published_at,
        }))
      );
    } catch (err: any) {
      console.error("Failed to load publications:", err);
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    load();
  }, [load]);

  const publish = useCallback(
    async (scopeType: PublicationScope, scopeValue: string | null, summary?: {
      totalAssignments: number;
      providersScheduled: number;
      availabilityCount: number;
      rulesCount: number;
      preferencesCount: number;
      openShifts: number;
    }) => {
      if (!user || !orgId) return;
      try {
        const { error } = await supabase.from("schedule_publications").upsert(
          {
            organization_id: orgId,
            month,
            year,
            scope_type: scopeType,
            scope_value: scopeValue,
            published_by: user.id,
            published_at: new Date().toISOString(),
          },
          { onConflict: "organization_id,year,month,scope_type,scope_value" }
        );
        if (error) throw error;
        await load();

        // Create in-app notifications for all providers
        const label = scopeType === "global"
          ? "all providers"
          : `${scopeType}: ${scopeValue}`;
        const monthName = new Date(year, month - 1).toLocaleString("default", { month: "long" });
        await createNotificationsForProviders(
          "Schedule Published",
          `The ${monthName} ${year} schedule has been published for ${label}. Your availability is now locked.`,
          "schedule_published",
          { month, year, scopeType, scopeValue }
        );

        // Send email notification with schedule summary
        try {
          await supabase.functions.invoke("send-schedule-email", {
            body: {
              month,
              year,
              scopeLabel: label,
              summary: summary || {
                totalAssignments: 0,
                providersScheduled: 0,
                availabilityCount: 0,
                rulesCount: 0,
                preferencesCount: 0,
                openShifts: 0,
              },
            },
          });
        } catch (emailErr) {
          console.warn("Failed to send schedule email:", emailErr);
        }

        toast({ title: "Published", description: `Schedule published for ${label}. Email notifications sent.` });
      } catch (err: any) {
        toast({ title: "Error publishing", description: err.message, variant: "destructive" });
      }
    },
    [user, orgId, month, year, load, toast]
  );

  const unpublish = useCallback(
    async (id: string) => {
      try {
        // Get publication info before deleting for notification
        const pub = publications.find((p) => p.id === id);
        const { error } = await supabase
          .from("schedule_publications")
          .delete()
          .eq("id", id);
        if (error) throw error;
        await load();

        if (pub) {
          const label = pub.scopeType === "global" ? "all providers" : `${pub.scopeType}: ${pub.scopeValue}`;
          const monthName = new Date(year, month - 1).toLocaleString("default", { month: "long" });
          await createNotificationsForProviders(
            "Schedule Unpublished",
            `The ${monthName} ${year} schedule has been unpublished for ${label}. You may now edit your availability.`,
            "schedule_unpublished",
            { month, year, scopeType: pub.scopeType, scopeValue: pub.scopeValue }
          );

        }

        toast({ title: "Unpublished", description: "Publication removed." });
      } catch (err: any) {
        toast({ title: "Error unpublishing", description: err.message, variant: "destructive" });
      }
    },
    [publications, load, toast, month, year]
  );

  const unpublishAll = useCallback(async () => {
    try {
      const { error } = await supabase
        .from("schedule_publications")
        .delete()
        .eq("month", month)
        .eq("year", year);
      if (error) throw error;
      await load();

      const monthName = new Date(year, month - 1).toLocaleString("default", { month: "long" });
      await createNotificationsForProviders(
        "Schedule Unpublished",
        `All ${monthName} ${year} schedule publications have been removed. You may now edit your availability.`,
        "schedule_unpublished",
        { month, year, scopeType: "global", scopeValue: null }
      );

      toast({ title: "All Unpublished", description: "All publications for this month removed." });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  }, [month, year, load, toast]);

  const isGloballyPublished = publications.some((p) => p.scopeType === "global");

  return { publications, loading, publish, unpublish, unpublishAll, isGloballyPublished, reload: load };
}

// Hook for providers to check if they are locked
export function useIsAvailabilityLocked(month: number, year: number) {
  const { user } = useAuth();
  const [isLocked, setIsLocked] = useState(false);
  const [lockReasons, setLockReasons] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const check = async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("schedule_publications")
          .select("*")
          .eq("month", month)
          .eq("year", year);

        if (error) throw error;

        const pubs = data || [];
        const reasons: string[] = [];

        // Check global
        if (pubs.some((p: any) => p.scope_type === "global")) {
          reasons.push("Schedule published globally");
        }

        // Check individual
        if (pubs.some((p: any) => p.scope_type === "individual" && p.scope_value === user.id)) {
          reasons.push("Schedule published for you individually");
        }

        // For role/location/employment_type, we'd need the provider's profile data
        // For now, we check if any non-global, non-individual scopes exist and note them
        const roleMatches = pubs.filter((p: any) => p.scope_type === "role");
        const locationMatches = pubs.filter((p: any) => p.scope_type === "location");
        const empMatches = pubs.filter((p: any) => p.scope_type === "employment_type");

        // Since we don't have provider role/location in profiles yet, just flag if any exist
        if (roleMatches.length > 0) {
          reasons.push(`Published for roles: ${roleMatches.map((p: any) => p.scope_value).join(", ")}`);
        }
        if (locationMatches.length > 0) {
          reasons.push(`Published for locations: ${locationMatches.map((p: any) => p.scope_value).join(", ")}`);
        }
        if (empMatches.length > 0) {
          reasons.push(`Published for: ${empMatches.map((p: any) => p.scope_value).join(", ")}`);
        }

        setIsLocked(reasons.length > 0);
        setLockReasons(reasons);
      } catch (err) {
        console.error("Failed to check publication status:", err);
      } finally {
        setLoading(false);
      }
    };
    check();
  }, [user, month, year]);

  return { isLocked, lockReasons, loading };
}
