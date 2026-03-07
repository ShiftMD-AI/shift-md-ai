import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const TIER_LIMITS: Record<string, number> = {
  small: 20,
  growing: 40,
  mid: 60,
  large: 80,
  enterprise: 200,
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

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

    const { month, year, totalDays, providerContext } = await req.json();

    // Get org + plan tier
    const { data: orgId } = await supabase.rpc("get_user_org_id", { _user_id: user.id });
    if (!orgId) throw new Error("No organization found");

    const { data: profile } = await supabase
      .from("profiles")
      .select("plan_tier")
      .eq("user_id", user.id)
      .maybeSingle();

    const tier = profile?.plan_tier || "growing";
    const maxSuggestions = TIER_LIMITS[tier] ?? TIER_LIMITS.growing;

    // Check usage
    const { data: usageRow } = await supabase
      .from("ai_usage_logs")
      .select("count")
      .eq("organization_id", orgId)
      .eq("function_name", "suggest-availability")
      .eq("month", month)
      .eq("year", year)
      .maybeSingle();

    const currentCount = usageRow?.count ?? 0;
    if (currentCount >= maxSuggestions) {
      return new Response(
        JSON.stringify({
          error: `Monthly limit reached (${maxSuggestions} availability suggestions for your ${tier} plan). Resets next month.`,
        }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const systemPrompt = `You are an AI scheduling assistant for ShiftMD, a medical clinic scheduling platform.

Your job is to suggest an availability schedule for a healthcare provider for ${month}/${year} (${totalDays} days).

PROVIDER CONTEXT:
${providerContext}

RULES FOR GENERATING AVAILABILITY:
1. Full-time staff (FT) should be available ~20-22 weekdays per month. Part-time (PT) should be available ~10-12 weekdays per month.
2. Weekends: FT staff should be available for ~2 weekends per month. PT staff for ~1 weekend.
3. Mark days as "preferred" when they align with the provider's shift preferences (e.g., morning-only preference → mark morning-preferred days as preferred).
4. Mark days as "unavailable" for:
   - Any PTO/leave already scheduled
   - Rotation block days (Friday before or Mon/Tue after on-call weekends)
   - Reasonable personal time (1-2 weekdays off)
5. Spread availability evenly across the month — avoid clustering.
6. If the provider has on-call rotation, factor in recovery days after on-call shifts.
7. Consider any notes or preferences the provider has expressed.
8. Assign appropriate shift preferences when the provider has stated preferences (Morning, Mid, Evening).
9. For on-call eligible providers, suggest ~2-3 on-call shifts per month on weekends/nights.

Use the suggest_availability tool to return your suggestions.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Please suggest an availability schedule for this provider for ${month}/${year}. The month has ${totalDays} days. Return the suggestions using the tool.` },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "suggest_availability",
              description: "Return suggested availability entries for each day of the month.",
              parameters: {
                type: "object",
                properties: {
                  entries: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        day: { type: "number", description: "Day of month (1-based)" },
                        type: { type: "string", enum: ["available", "unavailable", "preferred"], description: "Availability type" },
                        shift: { type: "string", enum: ["Morning", "Mid", "Evening", "On-Call", ""], description: "Preferred shift, empty if no preference" },
                        notes: { type: "string", description: "Brief reason for this suggestion" },
                      },
                      required: ["day", "type"],
                      additionalProperties: false,
                    },
                  },
                  summary: { type: "string", description: "Brief summary of the suggested schedule (2-3 sentences)" },
                },
                required: ["entries", "summary"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "suggest_availability" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits used up. Please contact your admin." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI suggestion failed" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const result = await response.json();
    const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];

    if (!toolCall) {
      return new Response(JSON.stringify({ error: "AI did not return structured suggestions" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const suggestions = JSON.parse(toolCall.function.arguments);

    // --- Increment usage counter ---
    await supabase
      .from("ai_usage_logs")
      .upsert(
        {
          organization_id: orgId,
          function_name: "suggest-availability",
          month,
          year,
          count: currentCount + 1,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "organization_id,function_name,month,year" }
      );

    return new Response(JSON.stringify(suggestions), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("suggest-availability error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
