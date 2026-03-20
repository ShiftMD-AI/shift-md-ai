import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  try {
    // Find demo user
    const { data: profiles } = await supabaseAdmin
      .from("profiles")
      .select("user_id")
      .eq("is_demo", true)
      .limit(1);

    if (!profiles || profiles.length === 0) {
      return new Response(JSON.stringify({ message: "No demo user found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const demoUserId = profiles[0].user_id;

    // Find demo user's organization via user_roles
    const { data: roles } = await supabaseAdmin
      .from("user_roles")
      .select("organization_id")
      .eq("user_id", demoUserId)
      .limit(1);

    if (roles && roles.length > 0) {
      const orgId = roles[0].organization_id;

      // Delete all org-scoped data
      await supabaseAdmin.from("schedule_assignments").delete().eq("organization_id", orgId);
      await supabaseAdmin.from("shift_swaps").delete().eq("organization_id", orgId);
      await supabaseAdmin.from("leave_requests").delete().eq("organization_id", orgId);
      await supabaseAdmin.from("clinic_config").delete().eq("organization_id", orgId);
      await supabaseAdmin.from("direct_messages").delete().eq("organization_id", orgId);
      await supabaseAdmin.from("ai_usage_logs").delete().eq("organization_id", orgId);
      await supabaseAdmin.from("subscription_addons").delete().eq("organization_id", orgId);

      // Delete staff members (except the demo user's own record)
      await supabaseAdmin
        .from("staff_members")
        .delete()
        .eq("organization_id", orgId);

      // Delete user roles and org
      await supabaseAdmin.from("user_roles").delete().eq("organization_id", orgId);
      await supabaseAdmin.from("organizations").delete().eq("id", orgId);
    }

    // Clean up demo user's personal data
    await supabaseAdmin.from("notifications").delete().eq("user_id", demoUserId);
    await supabaseAdmin.from("provider_availability").delete().eq("user_id", demoUserId);
    await supabaseAdmin.from("provider_availability_notes").delete().eq("user_id", demoUserId);
    await supabaseAdmin.from("provider_preferences").delete().eq("user_id", demoUserId);
    await supabaseAdmin.from("calendar_sync_tokens").delete().eq("user_id", demoUserId);

    // Now re-seed: create a fresh org and staff for demo
    const { data: org } = await supabaseAdmin
      .from("organizations")
      .insert({ name: "Valley Urgent Care (Demo)" })
      .select("id")
      .single();

    if (org) {
      // Assign demo user as admin
      await supabaseAdmin.from("user_roles").insert({
        user_id: demoUserId,
        organization_id: org.id,
        role: "admin",
      });

      // Create demo staff members
      const demoStaff = [
        { name: "Dr. Sarah Chen", email: "sarah.chen@demo.clinic", initials: "SC", role: "MD", employment_type: "FT", seniority: 5, on_call_eligible: true, monthly_hours: 160, user_id: demoUserId },
        { name: "Dr. James Adams", email: "james.adams@demo.clinic", initials: "JA", role: "MD", employment_type: "FT", seniority: 8, on_call_eligible: true, monthly_hours: 160 },
        { name: "PA Mike Torres", email: "mike.torres@demo.clinic", initials: "MT", role: "PA", employment_type: "FT", seniority: 3, on_call_eligible: true, monthly_hours: 140 },
        { name: "PA Lisa White", email: "lisa.white@demo.clinic", initials: "LW", role: "PA", employment_type: "PT", seniority: 2, on_call_eligible: true, monthly_hours: 80 },
        { name: "NP Andrea Bell", email: "andrea.bell@demo.clinic", initials: "AB", role: "NP", employment_type: "FT", seniority: 4, on_call_eligible: true, monthly_hours: 160 },
        { name: "MA Jessica Park", email: "jessica.park@demo.clinic", initials: "JP", role: "MA", employment_type: "FT", seniority: 4, on_call_eligible: false, monthly_hours: 160 },
        { name: "MA David Kim", email: "david.kim@demo.clinic", initials: "DK", role: "MA", employment_type: "FT", seniority: 1, on_call_eligible: false, monthly_hours: 160 },
        { name: "Rachel Green", email: "rachel.green@demo.clinic", initials: "RG", role: "Front Desk", employment_type: "FT", seniority: 6, on_call_eligible: false, monthly_hours: 160 },
        { name: "Tom Harris", email: "tom.harris@demo.clinic", initials: "TH", role: "Front Desk", employment_type: "PT", seniority: 1, on_call_eligible: false, monthly_hours: 80 },
      ];

      const staffRows = demoStaff.map((s) => ({
        ...s,
        organization_id: org.id,
        availability_status: Math.random() > 0.3 ? "submitted" : "pending",
      }));

      await supabaseAdmin.from("staff_members").insert(staffRows);

      // Add clinic config
      const configs = [
        {
          organization_id: org.id,
          config_type: "clinic_info",
          config: JSON.stringify({ name: "Valley Urgent Care (Demo)", city: "Austin", state: "TX", locations: "2", phone: "(555) 123-4567" }),
        },
        {
          organization_id: org.id,
          config_type: "shifts",
          config: JSON.stringify([
            { id: "s1", name: "Morning", startTime: "06:00", endTime: "14:00", color: "amber", isOnCall: false },
            { id: "s2", name: "Mid", startTime: "10:00", endTime: "18:00", color: "sky", isOnCall: false },
            { id: "s3", name: "Evening", startTime: "14:00", endTime: "22:00", color: "indigo", isOnCall: false },
            { id: "s4", name: "On-Call", startTime: "22:00", endTime: "06:00", color: "rose", isOnCall: true },
          ]),
        },
      ];
      await supabaseAdmin.from("clinic_config").insert(configs);
    }

    return new Response(JSON.stringify({ message: "Demo data reset successfully" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Reset demo error:", err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
