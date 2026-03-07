import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { buildMockSchedule, type ShiftAssignment } from "@/lib/mockData";

type ScheduleMap = Record<string, ShiftAssignment[]>;

export function useGenerateSchedule() {
  const { isDemo } = useAuth();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async (
    month: number,
    year: number,
    customPrompt?: string
  ): Promise<ScheduleMap> => {
    setError(null);

    if (isDemo) {
      return buildMockSchedule();
    }

    setIsGenerating(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke("generate-schedule", {
        body: { month, year, customPrompt },
      });

      if (fnError) throw new Error(fnError.message || "Generation failed");
      if (data?.error) throw new Error(data.error);
      if (!data?.schedule) throw new Error("No schedule returned");

      return data.schedule as ScheduleMap;
    } catch (err: any) {
      const msg = err?.message || "Schedule generation failed";
      setError(msg);
      throw err;
    } finally {
      setIsGenerating(false);
    }
  };

  return { generate, isGenerating, error };
}
