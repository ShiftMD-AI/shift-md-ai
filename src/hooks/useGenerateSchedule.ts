import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { buildMockSchedule, type ShiftAssignment } from "@/lib/mockData";

type ScheduleMap = Record<string, ShiftAssignment[]>;

const DEMO_GEN_KEY = "shiftmd_demo_gens";
const DEMO_DAILY_LIMIT = 2;

function getDemoGenCount(): { count: number; date: string } {
  try {
    const stored = localStorage.getItem(DEMO_GEN_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      const today = new Date().toISOString().slice(0, 10);
      if (parsed.date === today) return parsed;
    }
  } catch {}
  return { count: 0, date: new Date().toISOString().slice(0, 10) };
}

function incrementDemoGenCount() {
  const today = new Date().toISOString().slice(0, 10);
  const current = getDemoGenCount();
  const newCount = current.date === today ? current.count + 1 : 1;
  localStorage.setItem(DEMO_GEN_KEY, JSON.stringify({ count: newCount, date: today }));
}

export class DemoLimitError extends Error {
  constructor() {
    super("demo_limit_reached");
    this.name = "DemoLimitError";
  }
}

export function useGenerateSchedule() {
  const { isDemo } = useAuth();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async (
    month: number,
    year: number,
    customPrompt?: string,
    currentSchedule?: ScheduleMap
  ): Promise<ScheduleMap> => {
    setError(null);

    if (isDemo) {
      const { count } = getDemoGenCount();
      if (count >= DEMO_DAILY_LIMIT) {
        throw new DemoLimitError();
      }
      incrementDemoGenCount();
      return buildMockSchedule();
    }

    setIsGenerating(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke("generate-schedule", {
        body: { month, year, customPrompt, currentSchedule },
      });

      if (fnError) {
        // Check if it's a rate limit error (429)
        if (fnError.message?.includes("Monthly limit reached") || (fnError as any)?.status === 429) {
          const msg = fnError.message || "Monthly AI generation limit reached for your plan.";
          setError(msg);
          throw new Error(msg);
        }
        throw new Error(fnError.message || "Generation failed");
      }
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
