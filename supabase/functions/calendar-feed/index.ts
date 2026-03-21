import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Generate ICS date format: YYYYMMDDTHHMMSS
function toICSDate(year: number, month: number, day: number, hour: number, minute: number): string {
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${year}${pad(month)}${pad(day)}T${pad(hour)}${pad(minute)}00`;
}

// Shift time mappings
const SHIFT_TIMES: Record<string, { startHour: number; startMin: number; endHour: number; endMin: number }> = {
  Morning: { startHour: 8, startMin: 0, endHour: 16, endMin: 0 },
  Mid: { startHour: 12, startMin: 0, endHour: 0, endMin: 0 }, // ends midnight next day
  Evening: { startHour: 16, startMin: 0, endHour: 0, endMin: 0 }, // ends midnight next day
  "On-Call": { startHour: 22, startMin: 0, endHour: 6, endMin: 0 }, // ends 6am next day
};

function escapeICS(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const token = url.searchParams.get("token");

    if (!token) {
      return new Response("Missing token parameter", {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "text/plain" },
      });
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Verify token and get user_id
    const { data: tokenData, error: tokenError } = await supabase
      .from("calendar_sync_tokens")
      .select("user_id, is_active")
      .eq("token", token)
      .single();

    if (tokenError || !tokenData || !tokenData.is_active) {
      return new Response("Invalid or inactive token", {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "text/plain" },
      });
    }

    const userId = tokenData.user_id;

    // Get user profile for display name
    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("user_id", userId)
      .single();

    const displayName = profile?.display_name || "Provider";

    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const months = [
      { month: currentMonth, year: currentYear },
      { month: currentMonth === 12 ? 1 : currentMonth + 1, year: currentMonth === 12 ? currentYear + 1 : currentYear },
      { month: currentMonth >= 11 ? (currentMonth + 2 - 12) : currentMonth + 2, year: currentMonth >= 11 ? currentYear + 1 : currentYear },
    ];

    // First get the user's staff_member record to find their staff_member_id
    const { data: staffMember } = await supabase
      .from("staff_members")
      .select("id, organization_id")
      .eq("user_id", userId)
      .eq("is_active", true)
      .single();

    const events: string[] = [];
    const stampDate = toICSDate(now.getFullYear(), now.getMonth() + 1, now.getDate(), now.getHours(), now.getMinutes());

    // 1. Fetch published schedule assignments (actual shifts the provider is working)
    if (staffMember) {
      const { data: assignments } = await supabase
        .from("schedule_assignments")
        .select("*")
        .eq("staff_member_id", staffMember.id)
        .in("month", months.map((m) => m.month))
        .in("year", months.map((m) => m.year));

      for (const entry of assignments || []) {
        const shift = entry.shift || "Morning";
        const times = SHIFT_TIMES[shift] || SHIFT_TIMES["Morning"];

        const dtStart = toICSDate(entry.year, entry.month, entry.day, times.startHour, times.startMin);

        let endDay = entry.day;
        let endMonth = entry.month;
        let endYear = entry.year;

        if (times.endHour <= times.startHour && shift !== "Morning") {
          const daysInMonth = new Date(entry.year, entry.month, 0).getDate();
          if (entry.day >= daysInMonth) {
            endDay = 1;
            endMonth = entry.month === 12 ? 1 : entry.month + 1;
            endYear = entry.month === 12 ? entry.year + 1 : entry.year;
          } else {
            endDay = entry.day + 1;
          }
        }

        const dtEnd = toICSDate(endYear, endMonth, endDay, times.endHour, times.endMin);
        const uid = `shift-${entry.id}@shiftmd`;

        events.push(
          `BEGIN:VEVENT\r\nUID:${uid}\r\nDTSTAMP:${stampDate}\r\nDTSTART:${dtStart}\r\nDTEND:${dtEnd}\r\nSUMMARY:${escapeICS(`${shift} Shift`)}\r\nDESCRIPTION:${escapeICS(`${shift} shift — ShiftMD`)}\r\nSTATUS:CONFIRMED\r\nEND:VEVENT`
        );
      }
    }

    // 2. Fetch availability entries (preferences/blackouts)
    const { data: availability, error: availError } = await supabase
      .from("provider_availability")
      .select("*")
      .eq("user_id", userId)
      .in("month", months.map((m) => m.month))
      .in("year", months.map((m) => m.year));

    if (availError) {
      console.error("Failed to fetch availability:", availError);
    }

    for (const entry of availability || []) {
      // Only show unavailable/blackout dates as all-day events
      if (entry.type !== "unavailable") continue;

      const dtStart = `${entry.year}${String(entry.month).padStart(2, "0")}${String(entry.day).padStart(2, "0")}`;
      const uid = `avail-${entry.id}@shiftmd`;

      events.push(
        `BEGIN:VEVENT\r\nUID:${uid}\r\nDTSTAMP:${stampDate}\r\nDTSTART;VALUE=DATE:${dtStart}\r\nSUMMARY:${escapeICS("Off (ShiftMD)")}\r\nDESCRIPTION:${escapeICS(entry.notes || "Unavailable")}\r\nTRANSP:TRANSPARENT\r\nSTATUS:CONFIRMED\r\nEND:VEVENT`
      );
    }

    // Build ICS file
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//ShiftMD//Schedule//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      `X-WR-CALNAME:ShiftMD - ${escapeICS(displayName)}`,
      "X-WR-TIMEZONE:America/Phoenix",
      "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
      "X-PUBLISHED-TTL:PT1H",
      ...events,
      "END:VCALENDAR",
    ].join("\r\n");

    return new Response(ics, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="shiftmd-schedule.ics"`,
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch (error: unknown) {
    console.error("Error in calendar-feed:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
