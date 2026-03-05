import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    }

    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { action, month, year, scopeType, scopeValue, adminEmail } = await req.json();

    // Get all user emails from auth
    const { data: usersData, error: usersError } = await supabaseAdmin.auth.admin.listUsers();
    if (usersError) throw usersError;

    const users = usersData?.users || [];
    if (users.length === 0) {
      return new Response(JSON.stringify({ success: true, sent: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const monthName = new Date(year, month - 1).toLocaleString("default", { month: "long" });
    const label = scopeType === "global"
      ? "all providers"
      : `${scopeType}: ${scopeValue}`;

    const subject = action === "publish"
      ? `Schedule Published — ${monthName} ${year}`
      : `Schedule Unpublished — ${monthName} ${year}`;

    const body = action === "publish"
      ? `The ${monthName} ${year} schedule has been published for ${label}. Your availability is now locked.`
      : `The ${monthName} ${year} schedule has been unpublished for ${label}. You may now edit your availability.`;

    // Send email via Supabase auth admin (invite/recovery endpoint as notification)
    // Note: For production, integrate a proper email service like Resend
    // For now, we log the intent and rely on in-app notifications
    console.log(`Email notification intent: ${subject} to ${users.length} users`);
    console.log(`Body: ${body}`);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Email notification logged. Connect an email service for delivery.",
        subject,
        recipientCount: users.length,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: unknown) {
    console.error("Error in notify-schedule-change:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
