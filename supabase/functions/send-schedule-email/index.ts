import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const FROM_EMAIL = "Zachary@shiftmd.co";
const FROM_NAME = "ShiftMD";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) throw new Error("RESEND_API_KEY not set");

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

    const { month, year, scopeLabel, summary } = await req.json();

    // Get org
    const { data: orgId } = await supabase.rpc("get_user_org_id", { _user_id: user.id });
    if (!orgId) throw new Error("No organization found");

    // Get clinic name
    const { data: clinicConfig } = await supabase
      .from("clinic_config")
      .select("config")
      .eq("organization_id", orgId)
      .eq("config_type", "clinic_info")
      .maybeSingle();

    const clinicName = clinicConfig?.config ? JSON.parse(clinicConfig.config).name || "Your clinic" : "Your clinic";

    // Get all staff members with emails
    const { data: staffMembers } = await supabase
      .from("staff_members")
      .select("email, name")
      .eq("organization_id", orgId)
      .eq("is_active", true);

    const recipients = (staffMembers || [])
      .filter((s: any) => s.email && s.email !== "demo@shifmd.com")
      .map((s: any) => s.email);

    if (recipients.length === 0) {
      return new Response(
        JSON.stringify({ success: true, sent: 0, reason: "no_recipients" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const monthName = new Date(year, month - 1).toLocaleString("default", { month: "long" });

    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f8f9fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<div style="max-width:560px;margin:0 auto;padding:40px 20px;">
  <div style="background:white;border-radius:12px;padding:32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
    <div style="text-align:center;margin-bottom:24px;">
      <div style="display:inline-block;background:#1a2540;border-radius:10px;padding:10px;margin-bottom:12px;">
        <img src="https://shiftmd.co/icon.png" alt="ShiftMD" width="28" height="28" style="display:block;" onerror="this.style.display='none'">
      </div>
      <h1 style="margin:0;font-size:20px;color:#111;">Schedule Published</h1>
      <p style="margin:4px 0 0;color:#666;font-size:14px;">${clinicName} — ${monthName} ${year}</p>
    </div>

    <p style="color:#333;font-size:15px;line-height:1.6;">
      The ${monthName} ${year} schedule has been published for ${scopeLabel}.
    </p>

    ${summary.totalAssignments > 0 ? `
    <div style="margin:20px 0;padding:16px;background:#f0fdf4;border-radius:8px;border:1px solid #bbf7d0;">
      <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#166534;">Schedule Summary</p>
      <table style="width:100%;border-collapse:collapse;font-size:13px;color:#333;">
        <tr>
          <td style="padding:4px 0;">Total shifts assigned</td>
          <td style="padding:4px 0;text-align:right;font-weight:600;">${summary.totalAssignments}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;">Providers scheduled</td>
          <td style="padding:4px 0;text-align:right;font-weight:600;">${summary.providersScheduled}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;">Availability submissions considered</td>
          <td style="padding:4px 0;text-align:right;font-weight:600;">${summary.availabilityCount}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;">Team rules applied</td>
          <td style="padding:4px 0;text-align:right;font-weight:600;">${summary.rulesCount}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;">Preferences honored</td>
          <td style="padding:4px 0;text-align:right;font-weight:600;">${summary.preferencesCount}</td>
        </tr>
        ${summary.openShifts > 0 ? `
        <tr>
          <td style="padding:8px 0 4px;border-top:1px solid #d1d5db;color:#dc2626;">Open shifts remaining</td>
          <td style="padding:8px 0 4px;border-top:1px solid #d1d5db;text-align:right;font-weight:600;color:#dc2626;">${summary.openShifts}</td>
        </tr>` : `
        <tr>
          <td style="padding:8px 0 4px;border-top:1px solid #d1d5db;color:#166534;">Coverage status</td>
          <td style="padding:8px 0 4px;border-top:1px solid #d1d5db;text-align:right;font-weight:600;color:#166534;">All shifts filled</td>
        </tr>`}
      </table>
    </div>` : ""}

    <div style="text-align:center;margin:28px 0;">
      <a href="https://app.shiftmd.co/dashboard?utm_source=email&utm_medium=notification&utm_campaign=schedule_published" style="display:inline-block;background:#1a2540;color:white;font-size:15px;font-weight:600;padding:12px 32px;border-radius:8px;text-decoration:none;">
        View Your Schedule
      </a>
    </div>

    <p style="color:#666;font-size:13px;line-height:1.6;text-align:center;">
      Your availability is now locked for ${monthName}. Contact your admin if you need changes.
    </p>
  </div>

  <p style="text-align:center;color:#999;font-size:12px;margin-top:20px;">
    ShiftMD — AI scheduling for urgent care<br>
    <a href="https://shiftmd.co" style="color:#999;">shiftmd.co</a>
  </p>
</div>
</body>
</html>`;

    // Send to each recipient
    let sentCount = 0;
    for (const to of recipients) {
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: `${FROM_NAME} <${FROM_EMAIL}>`,
            to: [to],
            subject: `${clinicName} — ${monthName} ${year} Schedule Published`,
            html,
          }),
        });

        if (res.ok) sentCount++;
        else console.error(`[send-schedule-email] Failed for ${to}:`, await res.text());
      } catch (err) {
        console.error(`[send-schedule-email] Error sending to ${to}:`, err);
      }
    }

    console.log(`[send-schedule-email] Sent ${sentCount}/${recipients.length} emails`);

    return new Response(
      JSON.stringify({ success: true, sent: sentCount, total: recipients.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("[send-schedule-email] Error:", err);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
