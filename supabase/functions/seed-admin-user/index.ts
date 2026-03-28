import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  try {
    const ADMIN_EMAIL = "zachary@shiftmd.co";
    const ADMIN_PASSWORD = "Logan29Ryan15Max17";

    // Check if user already exists
    const { data: existing } = await supabaseAdmin.auth.admin.listUsers();
    let adminUser = existing?.users?.find((u) => u.email === ADMIN_EMAIL);

    if (!adminUser) {
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        email_confirm: true,
        user_metadata: { display_name: "Zachary Hawley" },
      });
      if (error) throw error;
      adminUser = data.user;
    }

    const userId = adminUser.id;

    // Ensure super_admin entry
    await supabaseAdmin.from("super_admins").upsert(
      { user_id: userId, email: ADMIN_EMAIL },
      { onConflict: "user_id" }
    );

    // Ensure profile with unlimited plan
    await supabaseAdmin.from("profiles").upsert(
      {
        user_id: userId,
        display_name: "Zachary Hawley",
        subscription_status: "active",
        plan_tier: "enterprise",
      },
      { onConflict: "user_id" }
    );

    // Check if admin already has an org
    const { data: existingRoles } = await supabaseAdmin
      .from("user_roles")
      .select("organization_id")
      .eq("user_id", userId)
      .limit(1);

    let orgId: string;

    if (existingRoles && existingRoles.length > 0) {
      orgId = existingRoles[0].organization_id;

      // Clear existing data for fresh reset
      await supabaseAdmin.from("schedule_assignments").delete().eq("organization_id", orgId);
      await supabaseAdmin.from("shift_swaps").delete().eq("organization_id", orgId);
      await supabaseAdmin.from("leave_requests").delete().eq("organization_id", orgId);
      await supabaseAdmin.from("clinic_config").delete().eq("organization_id", orgId);
      await supabaseAdmin.from("ai_usage_logs").delete().eq("organization_id", orgId);
      await supabaseAdmin.from("schedule_preferences").delete().eq("organization_id", orgId);
      await supabaseAdmin.from("staff_members").delete().eq("organization_id", orgId);
    } else {
      // Create org
      const { data: org } = await supabaseAdmin
        .from("organizations")
        .insert({ name: "Valley Urgent Care (Demo)" })
        .select("id")
        .single();

      if (!org) throw new Error("Failed to create organization");
      orgId = org.id;

      await supabaseAdmin.from("user_roles").insert({
        user_id: userId,
        organization_id: orgId,
        role: "admin",
      });
    }

    // Seed demo staff (same as public demo)
    const demoStaff = [
      { name: "Dr. Sarah Chen", email: "sarah.chen@demo.clinic", initials: "SC", role: "MD", employment_type: "FT", seniority: 5, on_call_eligible: true, monthly_hours: 160, user_id: userId },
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
      organization_id: orgId,
      availability_status: Math.random() > 0.3 ? "submitted" : "pending",
    }));

    await supabaseAdmin.from("staff_members").insert(staffRows);

    // Seed clinic config
    const configs = [
      {
        organization_id: orgId,
        config_type: "clinic_info",
        config: JSON.stringify({
          name: "Valley Urgent Care (Demo)",
          city: "Phoenix",
          state: "AZ",
          locations: "2",
          phone: "(480) 555-0100",
        }),
      },
      {
        organization_id: orgId,
        config_type: "shifts",
        config: JSON.stringify([
          { id: "s1", name: "Morning", startTime: "06:00", endTime: "14:00", color: "amber", isOnCall: false },
          { id: "s2", name: "Mid", startTime: "10:00", endTime: "18:00", color: "sky", isOnCall: false },
          { id: "s3", name: "Evening", startTime: "14:00", endTime: "22:00", color: "indigo", isOnCall: false },
          { id: "s4", name: "On-Call", startTime: "22:00", endTime: "06:00", color: "rose", isOnCall: true },
        ]),
      },
      {
        organization_id: orgId,
        config_type: "coverage",
        config: JSON.stringify([
          { shiftId: "s1", shiftName: "Morning", weekdayMin: 3, weekendMin: 2 },
          { shiftId: "s2", shiftName: "Mid", weekdayMin: 2, weekendMin: 1 },
          { shiftId: "s3", shiftName: "Evening", weekdayMin: 3, weekendMin: 2 },
          { shiftId: "s4", shiftName: "On-Call", weekdayMin: 1, weekendMin: 1 },
        ]),
      },
    ];
    await supabaseAdmin.from("clinic_config").insert(configs);

    // Seed some provider availability for current month
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    const daysInMonth = new Date(year, month, 0).getDate();

    // Get inserted staff IDs
    const { data: insertedStaff } = await supabaseAdmin
      .from("staff_members")
      .select("id, user_id, name")
      .eq("organization_id", orgId);

    if (insertedStaff) {
      const availRows: any[] = [];
      for (const s of insertedStaff) {
        if (!s.user_id) continue; // only seed for staff with user_ids
        for (let day = 1; day <= daysInMonth; day++) {
          const rand = Math.random();
          if (rand < 0.15) {
            availRows.push({ user_id: s.user_id, month, year, day, type: "unavailable" });
          } else if (rand < 0.35) {
            availRows.push({ user_id: s.user_id, month, year, day, type: "preferred", shift: Math.random() > 0.5 ? "Morning" : "Evening" });
          }
        }
      }
      if (availRows.length > 0) {
        await supabaseAdmin.from("provider_availability").insert(availRows);
      }
    }

    return new Response(
      JSON.stringify({ success: true, userId, orgId, message: "Admin account seeded with demo data" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("[seed-admin-user] Error:", err);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
