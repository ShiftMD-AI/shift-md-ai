import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Monthly generation limits per plan tier
// Math: Claude Sonnet 4 ~$0.12-0.17/gen depending on team size
// Target: AI cost ≤ 5% of revenue → 95%+ margins on AI alone
// Typical usage: 1-3 gens/month. Limits are guardrails, not targets.
//
// Tier        | Price | Limit | Max AI Cost | Margin
// Small $49   |  $49  |   10  |    $1.20    | 97.6%
// Growing $79 |  $79  |   20  |    $2.60    | 96.7%
// Mid $119    | $119  |   25  |    $3.50    | 97.1%
// Large $169  | $169  |   30  |    $4.80    | 97.2%
// Enterprise  | $219  |   50  |    $8.50    | 96.1%
const TIER_LIMITS: Record<string, number> = {
  small: 10,
  growing: 20,
  mid: 25,
  large: 30,
  enterprise: 50,
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY not configured");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // Auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header");
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !user) throw new Error("Unauthorized");

    const { month, year, customPrompt, currentSchedule } = await req.json();

    // Get org
    const { data: orgId } = await supabase.rpc("get_user_org_id", { _user_id: user.id });
    if (!orgId) throw new Error("No organization found");

    // --- Rate limiting (skip for super admins) ---
    const { data: superAdminRow } = await supabase
      .from("super_admins")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    const isSuperAdmin = !!superAdminRow;

    const { data: profile } = await supabase
      .from("profiles")
      .select("plan_tier")
      .eq("user_id", user.id)
      .maybeSingle();

    const tier = profile?.plan_tier || "growing";
    const maxGenerations = TIER_LIMITS[tier] ?? TIER_LIMITS.growing;

    const { data: usageRow } = await supabase
      .from("ai_usage_logs")
      .select("count")
      .eq("organization_id", orgId)
      .eq("function_name", "generate-schedule")
      .eq("month", month)
      .eq("year", year)
      .maybeSingle();

    const currentCount = usageRow?.count ?? 0;
    if (!isSuperAdmin && currentCount >= maxGenerations) {
      return new Response(
        JSON.stringify({
          error: `Monthly limit reached (${maxGenerations} schedule generations for your ${tier} plan). Resets next month.`,
        }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch all data in parallel
    const [staffRes, availRes, leaveRes, rulesRes, prefsRes, configRes] = await Promise.all([
      supabase.from("staff_members").select("*").eq("organization_id", orgId).eq("is_active", true),
      supabase.from("provider_availability").select("*").eq("month", month).eq("year", year),
      supabase.from("leave_requests").select("*").eq("organization_id", orgId).eq("month", month).eq("year", year).eq("status", "approved"),
      supabase.from("team_rules").select("*").eq("organization_id", orgId).eq("active", true).order("sort_order"),
      supabase.from("schedule_preferences").select("*").eq("organization_id", orgId).eq("active", true).order("created_at", { ascending: false }).limit(50),
      supabase.from("clinic_config").select("*").eq("organization_id", orgId),
    ]);

    const staff = staffRes.data || [];
    const availability = availRes.data || [];
    const leaves = leaveRes.data || [];
    const rules = rulesRes.data || [];
    const preferences = prefsRes.data || [];
    const configs = configRes.data || [];

    if (staff.length === 0) throw new Error("No active staff members found");

    const daysInMonth = new Date(year, month, 0).getDate();

    // Parse clinic configs
    const coverageConfig = configs.find((c: any) => c.config_type === "coverage");
    const coverageRules = coverageConfig ? JSON.parse(coverageConfig.config) : null;

    // Build prompt
    const staffInfo = staff.map(s => {
      const locations = s.locations?.length > 0 ? `, Locations: ${s.locations.join("/")}` : "";
      const rotation = s.rotation_frequency ? `, Rotation: every ${s.rotation_frequency} days` : "";
      const blocking = [
        s.block_friday_before ? "block Fri before rotation" : "",
        s.block_monday_tuesday_after ? "block Mon-Tue after rotation" : "",
      ].filter(Boolean).join(", ");
      const blockInfo = blocking ? `, Blocks: ${blocking}` : "";
      return `- ${s.name} (ID: ${s.id}, Role: ${s.role}, Type: ${s.employment_type}, Hours: ${s.monthly_hours}/mo, Seniority: ${s.seniority}, On-call eligible: ${s.on_call_eligible}${locations}${rotation}${blockInfo})`;
    }).join("\n");

    // Group availability by staff for a clearer picture
    const availByStaff: Record<string, any[]> = {};
    for (const a of availability) {
      const staffMember = staff.find(s => s.user_id === a.user_id);
      const name = staffMember?.name || a.user_id;
      if (!availByStaff[name]) availByStaff[name] = [];
      availByStaff[name].push(a);
    }

    const availInfo = availability.length > 0
      ? Object.entries(availByStaff).map(([name, entries]) => {
          const preferred = entries.filter((a: any) => a.type === "preferred").map((a: any) => `Day ${a.day}${a.shift ? ` (${a.shift})` : ""}`);
          const unavailable = entries.filter((a: any) => a.type === "unavailable").map((a: any) => `Day ${a.day}${a.shift ? ` (${a.shift})` : ""}`);
          const available = entries.filter((a: any) => a.type === "available").map((a: any) => `Day ${a.day}${a.shift ? ` (${a.shift})` : ""}`);
          const parts = [];
          if (preferred.length > 0) parts.push(`PREFERRED: ${preferred.join(", ")}`);
          if (unavailable.length > 0) parts.push(`UNAVAILABLE: ${unavailable.join(", ")}`);
          if (available.length > 0) parts.push(`Available: ${available.join(", ")}`);
          return `- ${name}: ${parts.join(" | ")}`;
        }).join("\n")
      : "No availability data submitted — assume all staff available unless on leave.";

    const leaveInfo = leaves.length > 0
      ? leaves.map(l => {
          const staffName = staff.find(s => s.id === l.staff_member_id)?.name || l.staff_member_id;
          return `- ${staffName}: Days ${l.start_day}-${l.end_day} OFF (${l.leave_type})`;
        }).join("\n")
      : "No approved leave requests.";

    const rulesInfo = rules.length > 0
      ? rules.map(r => `- ${r.name}: ${r.description}`).join("\n")
      : "No custom team rules — use standard scheduling best practices.";

    const systemPrompt = `You are an expert clinic scheduling AI. Generate a COMPLETE monthly staff schedule.

MONTH: ${month}/${year} (${daysInMonth} days)

STAFF MEMBERS:
${staffInfo}

SHIFT TYPES:
- Morning (6AM-2PM): Need 3 staff minimum (at least 1 MD)
- Mid (10AM-6PM): Need 2 staff minimum
- Evening (2PM-10PM): Need 3 staff minimum (at least 1 MD)
- On-Call (10PM-6AM): Need 1 staff (MUST be on_call_eligible)

PROVIDER AVAILABILITY:
${availInfo}

APPROVED LEAVE (NEVER schedule these staff on these days):
${leaveInfo}

CUSTOM TEAM RULES (MUST follow):
${rulesInfo}

HARD CONSTRAINTS:
1. NEVER schedule staff on approved leave days
2. NEVER schedule staff on days they marked UNAVAILABLE in availability
3. On-Call shifts only for on_call_eligible staff
4. No more than 5 consecutive working days without a day off
5. Part-time (PT) staff get proportionally fewer shifts: (monthly_hours / 160) × full-time shifts
6. At least 10 hours rest between shifts (no Evening then Morning next day)
7. Every day must have coverage for all 4 shift types
8. Respect rotation_frequency and blocking rules (block_friday_before, block_monday_tuesday_after)
9. Staff with locations assigned should only be scheduled at their assigned locations
10. Total shift hours per provider should not exceed their monthly_hours

OPTIMIZATION GOAL:
- MINIMIZE open shifts. Fill every slot. Only leave a shift open if there is genuinely no eligible staff member available.

SOFT CONSTRAINTS (honor when possible, in priority order):
1. Schedule staff on days/shifts they marked PREFERRED first
2. Honor provider availability preferences — "preferred" > "available" > unsubmitted
3. Balance total shifts fairly across same-role staff based on seniority
4. Distribute weekend shifts equitably
5. Senior staff get slight preference for preferred shifts
6. Minimize back-to-back on-call assignments for the same provider

${preferences.length > 0 ? `LEARNED PREFERENCES (from past admin edits and feedback — follow these when possible):\n${preferences.map((p: any) => `- [${p.source}] ${p.description}`).join("\n")}` : ""}

${customPrompt ? `ADDITIONAL ADMIN INSTRUCTIONS:\n${customPrompt}` : ""}

${currentSchedule ? `CURRENT SCHEDULE (admin wants adjustments — use as starting point and apply the instructions above):\n${Object.entries(currentSchedule).slice(0, 100).map(([key, assignments]: [string, any[]]) => `${key}: ${assignments.map((a: any) => `${a.staffName}(${a.role})`).join(", ")}`).join("\n")}` : ""}

Generate assignments for ALL ${daysInMonth} days × 4 shifts. Use actual staff IDs from the list above.`;

    console.log(`[generate-schedule] Generating for ${month}/${year}, ${staff.length} staff, ${rules.length} rules`);

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 16000,
        system: systemPrompt,
        messages: [
          { role: "user", content: `Create the complete schedule for ${daysInMonth} days. Assign real staff IDs to every shift slot. Minimize open shifts.` },
        ],
        tools: [{
          name: "create_schedule",
          description: "Create the monthly schedule with all staff assignments across all days and shifts",
          input_schema: {
            type: "object",
            properties: {
              assignments: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    day: { type: "number", description: "Day of month 1-31" },
                    shift: { type: "string", enum: ["Morning", "Mid", "Evening", "On-Call"] },
                    staff_id: { type: "string", description: "Staff member UUID" },
                  },
                  required: ["day", "shift", "staff_id"],
                },
              },
            },
            required: ["assignments"],
          },
        }],
        tool_choice: { type: "tool", name: "create_schedule" },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("[generate-schedule] Claude API error:", response.status, errText);
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited — please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402 || response.status === 400) {
        const errData = JSON.parse(errText).error?.message || errText;
        return new Response(JSON.stringify({ error: `AI generation failed: ${errData}` }), {
          status: response.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI generation failed: ${response.status}`);
    }

    const aiResult = await response.json();
    const toolUseBlock = aiResult.content?.find((b: any) => b.type === "tool_use" && b.name === "create_schedule");
    if (!toolUseBlock?.input) throw new Error("Claude did not return a schedule");

    const { assignments } = toolUseBlock.input;
    if (!Array.isArray(assignments) || assignments.length === 0) {
      throw new Error("AI returned empty schedule");
    }

    // Build schedule map keyed by "day-shift"
    const staffMap = Object.fromEntries(staff.map(s => [s.id, s]));
    const scheduleMap: Record<string, { staffId: string; staffName: string; role: string }[]> = {};

    let validCount = 0;
    for (const a of assignments) {
      const s = staffMap[a.staff_id];
      if (!s) continue;
      const key = `${a.day}-${a.shift}`;
      if (!scheduleMap[key]) scheduleMap[key] = [];
      if (!scheduleMap[key].some(x => x.staffId === s.id)) {
        scheduleMap[key].push({ staffId: s.id, staffName: s.name, role: s.role });
        validCount++;
      }
    }

    console.log(`[generate-schedule] Generated ${validCount} valid assignments across ${Object.keys(scheduleMap).length} slots`);

    // --- Increment usage counter ---
    await supabase
      .from("ai_usage_logs")
      .upsert(
        {
          organization_id: orgId,
          function_name: "generate-schedule",
          month,
          year,
          count: currentCount + 1,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "organization_id,function_name,month,year" }
      );

    return new Response(JSON.stringify({ schedule: scheduleMap }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[generate-schedule] Error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
