import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const { action, ...body } = await req.json();

    // ── CREATE INVITE (admin only) ──
    if (action === "create") {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader) throw new Error("Unauthorized");
      const token = authHeader.replace("Bearer ", "");
      const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
      if (authErr || !user) throw new Error("Unauthorized");

      // Block demo users from inviting
      const { data: profile } = await supabase
        .from("profiles")
        .select("is_demo")
        .eq("user_id", user.id)
        .single();
      if (profile?.is_demo) throw new Error("Inviting is not available in demo mode");

      // Verify admin role
      const { data: hasAdmin } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      if (!hasAdmin) throw new Error("Only admins can create invites");

      const { staff_member_id } = body;
      if (!staff_member_id) throw new Error("staff_member_id required");

      // Generate token
      const inviteToken = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");

      const { error: updateErr } = await supabase
        .from("staff_members")
        .update({ invite_token: inviteToken, invite_status: "invited" })
        .eq("id", staff_member_id);

      if (updateErr) throw updateErr;

      const origin = req.headers.get("origin") || "https://shift-md-ai.lovable.app";
      const inviteUrl = `${origin}/onboarding/provider?token=${inviteToken}`;

      return new Response(JSON.stringify({ invite_url: inviteUrl, token: inviteToken }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── VALIDATE TOKEN (unauthenticated) ──
    if (action === "validate") {
      const { token: inviteToken } = body;
      if (!inviteToken) throw new Error("Token required");

      const { data: staff, error } = await supabase
        .from("staff_members")
        .select("id, name, email, role, organization_id, invite_status, organizations(name)")
        .eq("invite_token", inviteToken)
        .single();

      if (error || !staff) {
        return new Response(JSON.stringify({ error: "Invalid or expired invite link" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (staff.invite_status === "completed") {
        return new Response(JSON.stringify({ error: "This invite has already been used" }), {
          status: 410,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const org = (staff as any).organizations;

      return new Response(JSON.stringify({
        staff_id: staff.id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
        clinic_name: org?.name || "Your Clinic",
        organization_id: staff.organization_id,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── COMPLETE ONBOARDING (after signup) ──
    if (action === "complete") {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader) throw new Error("Unauthorized");
      const token = authHeader.replace("Bearer ", "");
      const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
      if (authErr || !user) throw new Error("Unauthorized");

      const { staff_id, preferences } = body;
      if (!staff_id) throw new Error("staff_id required");

      // Link user to staff member
      const { data: staff, error: staffErr } = await supabase
        .from("staff_members")
        .update({
          user_id: user.id,
          invite_status: "completed",
          invite_token: null,
        })
        .eq("id", staff_id)
        .select("organization_id")
        .single();

      if (staffErr || !staff) throw new Error("Failed to link account");

      // Create provider role
      await supabase.from("user_roles").insert({
        user_id: user.id,
        organization_id: staff.organization_id,
        role: "provider",
      });

      // Save preferences if provided
      if (preferences?.shifts) {
        const prefRows = Object.entries(preferences.shifts)
          .filter(([, v]) => v !== "neutral")
          .map(([shiftName, pref]) => ({
            user_id: user.id,
            preference_type: "shift_time",
            label: `${pref === "prefer" ? "Prefer" : "Avoid"} ${shiftName}`,
            priority: pref === "prefer" ? "strong" : "soft",
            value: JSON.stringify({ shift: shiftName, preference: pref }),
          }));

        if (prefRows.length > 0) {
          await supabase.from("provider_preferences").insert(prefRows);
        }
      }

      // Save blackout dates
      if (preferences?.blackoutDays?.length > 0) {
        const now = new Date();
        const month = now.getMonth() + 1;
        const year = now.getFullYear();
        const availRows = preferences.blackoutDays.map((day: number) => ({
          user_id: user.id,
          day,
          month,
          year,
          type: "unavailable",
        }));
        await supabase.from("provider_availability").insert(availRows);
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (e) {
    console.error("[provider-invite] Error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
