import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

export type AvailabilityType = "available" | "unavailable" | "preferred";

export interface DayEntry {
  id?: string;
  day: number;
  type: AvailabilityType;
  location?: string;
  shift?: string;
  notes?: string;
}

export interface AvailabilitySubmission {
  userId: string;
  displayName: string;
  month: number;
  year: number;
  entries: DayEntry[];
  generalNotes: string;
  submittedAt: string | null;
}

export function useProviderAvailability(month: number, year: number) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [entries, setEntries] = useState<DayEntry[]>([]);
  const [generalNotes, setGeneralNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);

  // Load entries from DB
  const loadEntries = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [{ data: availData, error: availErr }, { data: notesData, error: notesErr }] = await Promise.all([
        supabase
          .from("provider_availability")
          .select("*")
          .eq("user_id", user.id)
          .eq("month", month)
          .eq("year", year),
        supabase
          .from("provider_availability_notes")
          .select("*")
          .eq("user_id", user.id)
          .eq("month", month)
          .eq("year", year)
          .maybeSingle(),
      ]);

      if (availErr) throw availErr;
      if (notesErr) throw notesErr;

      const mapped: DayEntry[] = (availData || []).map((row: any) => ({
        id: row.id,
        day: row.day,
        type: row.type as AvailabilityType,
        location: row.location || undefined,
        shift: row.shift || undefined,
        notes: row.notes || undefined,
      }));

      setEntries(mapped);
      setGeneralNotes(notesData?.general_notes || "");
      setSubmittedAt(notesData?.submitted_at || null);
    } catch (err: any) {
      console.error("Failed to load availability:", err);
    } finally {
      setLoading(false);
    }
  }, [user, month, year]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  // Save a single day entry (upsert)
  const saveDay = useCallback(async (entry: DayEntry) => {
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("provider_availability")
        .upsert(
          {
            user_id: user.id,
            month,
            year,
            day: entry.day,
            type: entry.type,
            location: entry.location || null,
            shift: entry.shift || null,
            notes: entry.notes || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,year,month,day" }
        );

      if (error) throw error;

      setEntries((prev) => {
        const filtered = prev.filter((e) => e.day !== entry.day);
        return [...filtered, entry].sort((a, b) => a.day - b.day);
      });
    } catch (err: any) {
      toast({ title: "Error saving", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }, [user, month, year, toast]);

  // Remove a day entry
  const removeDay = useCallback(async (day: number) => {
    if (!user) return;
    try {
      const { error } = await supabase
        .from("provider_availability")
        .delete()
        .eq("user_id", user.id)
        .eq("month", month)
        .eq("year", year)
        .eq("day", day);

      if (error) throw error;
      setEntries((prev) => prev.filter((e) => e.day !== day));
    } catch (err: any) {
      toast({ title: "Error removing", description: err.message, variant: "destructive" });
    }
  }, [user, month, year, toast]);

  // Save general notes
  const saveGeneralNotes = useCallback(async (notes: string) => {
    if (!user) return;
    try {
      const { error } = await supabase
        .from("provider_availability_notes")
        .upsert(
          {
            user_id: user.id,
            month,
            year,
            general_notes: notes,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,year,month" }
        );
      if (error) throw error;
      setGeneralNotes(notes);
    } catch (err: any) {
      toast({ title: "Error saving notes", description: err.message, variant: "destructive" });
    }
  }, [user, month, year, toast]);

  // Submit availability (mark as submitted)
  const submitAvailability = useCallback(async () => {
    if (!user) return;
    if (entries.length === 0) {
      toast({ title: "No entries", description: "Please mark at least one day.", variant: "destructive" });
      return false;
    }
    try {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from("provider_availability_notes")
        .upsert(
          {
            user_id: user.id,
            month,
            year,
            general_notes: generalNotes,
            submitted_at: now,
            updated_at: now,
          },
          { onConflict: "user_id,year,month" }
        );
      if (error) throw error;
      setSubmittedAt(now);
      toast({ title: "Availability Submitted", description: `${entries.length} days submitted for ${month}/${year}.` });
      return true;
    } catch (err: any) {
      toast({ title: "Error submitting", description: err.message, variant: "destructive" });
      return false;
    }
  }, [user, month, year, entries, generalNotes, toast]);

  return {
    entries,
    generalNotes,
    setGeneralNotes: saveGeneralNotes,
    loading,
    saving,
    submittedAt,
    saveDay,
    removeDay,
    submitAvailability,
  };
}

// Hook for admin to read all submissions
export function useAllAvailability(month: number, year: number) {
  const [submissions, setSubmissions] = useState<AvailabilitySubmission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [{ data: availData, error: availErr }, { data: notesData, error: notesErr }, { data: profiles, error: profileErr }] = await Promise.all([
          supabase
            .from("provider_availability")
            .select("*")
            .eq("month", month)
            .eq("year", year),
          supabase
            .from("provider_availability_notes")
            .select("*")
            .eq("month", month)
            .eq("year", year),
          supabase
            .from("profiles")
            .select("user_id, display_name"),
        ]);

        if (availErr) throw availErr;
        if (notesErr) throw notesErr;
        if (profileErr) throw profileErr;

        // Group by user_id
        const byUser = new Map<string, DayEntry[]>();
        for (const row of (availData || [])) {
          const uid = row.user_id;
          if (!byUser.has(uid)) byUser.set(uid, []);
          byUser.get(uid)!.push({
            id: row.id,
            day: row.day,
            type: row.type as AvailabilityType,
            location: row.location || undefined,
            shift: row.shift || undefined,
            notes: row.notes || undefined,
          });
        }

        const profileMap = new Map<string, string>();
        for (const p of (profiles || [])) {
          profileMap.set(p.user_id, p.display_name || "Unknown");
        }

        const notesMap = new Map<string, { generalNotes: string; submittedAt: string | null }>();
        for (const n of (notesData || [])) {
          notesMap.set(n.user_id, {
            generalNotes: n.general_notes || "",
            submittedAt: n.submitted_at,
          });
        }

        // Merge: include all users who have entries OR notes
        const allUserIds = new Set([...byUser.keys(), ...notesMap.keys()]);
        const subs: AvailabilitySubmission[] = [];
        for (const uid of allUserIds) {
          const noteInfo = notesMap.get(uid);
          subs.push({
            userId: uid,
            displayName: profileMap.get(uid) || "Unknown",
            month,
            year,
            entries: (byUser.get(uid) || []).sort((a, b) => a.day - b.day),
            generalNotes: noteInfo?.generalNotes || "",
            submittedAt: noteInfo?.submittedAt || null,
          });
        }

        setSubmissions(subs);
      } catch (err: any) {
        console.error("Failed to load all availability:", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [month, year]);

  return { submissions, loading };
}
