import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const FROM_EMAIL = "Zachary@shiftmd.co";
const FROM_NAME = "Zachary from ShiftMD";

// ── Email sequence templates ──
interface EmailTemplate {
  subject: string;
  html: string;
}

function getWelcomeEmail(context: string, actions: string[]): EmailTemplate {
  const actionSummary = actions.length > 0
    ? `<p style="color:#666;font-size:14px;">While you were exploring, you ${
        actions.includes("schedule_generated") ? "generated an AI schedule, " : ""
      }${actions.includes("availability_submitted") ? "submitted availability, " : ""
      }and more. Imagine doing that for your real clinic.</p>`
    : "";

  return {
    subject: "Your ShiftMD demo — here's what's next",
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f8f9fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<div style="max-width:560px;margin:0 auto;padding:40px 20px;">
  <div style="background:white;border-radius:12px;padding:32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
    <div style="text-align:center;margin-bottom:24px;">
      <div style="display:inline-block;background:#2563eb;border-radius:10px;padding:10px;margin-bottom:12px;">
        <img src="https://shiftmd.co/icon.png" alt="ShiftMD" width="28" height="28" style="display:block;" onerror="this.style.display='none'">
      </div>
      <h1 style="margin:0;font-size:22px;color:#111;">Thanks for trying ShiftMD!</h1>
    </div>

    <p style="color:#333;font-size:15px;line-height:1.6;">
      Hey! Zachary here. I saw you were checking out the demo — thanks for giving ShiftMD a spin.
    </p>

    ${actionSummary}

    <p style="color:#333;font-size:15px;line-height:1.6;">
      ShiftMD was built specifically for urgent care clinics like yours. Here's what you get with a free trial:
    </p>

    <ul style="color:#333;font-size:14px;line-height:1.8;padding-left:20px;">
      <li><strong>AI schedule generation</strong> — saves hours of manual work every month</li>
      <li><strong>Automated availability collection</strong> — no more spreadsheets or texts</li>
      <li><strong>Shift swap management</strong> — staff handle trades, you just approve</li>
      <li><strong>14-day free trial</strong> — no credit card required</li>
    </ul>

    <div style="text-align:center;margin:28px 0;">
      <a href="https://app.shiftmd.co/login?utm_source=email&utm_medium=drip&utm_campaign=demo_welcome" style="display:inline-block;background:#2563eb;color:white;font-size:15px;font-weight:600;padding:12px 32px;border-radius:8px;text-decoration:none;">
        Start your free trial
      </a>
    </div>

    <p style="color:#666;font-size:14px;line-height:1.6;">
      Questions? Just reply to this email — it comes straight to me.
    </p>

    <p style="color:#333;font-size:14px;">
      — Zachary<br>
      <span style="color:#999;font-size:13px;">Founder, ShiftMD</span>
    </p>
  </div>

  <p style="text-align:center;color:#999;font-size:12px;margin-top:20px;">
    ShiftMD — AI scheduling for urgent care<br>
    <a href="https://shiftmd.co" style="color:#999;">shiftmd.co</a>
  </p>
</div>
</body>
</html>`,
  };
}

function getFeatureRecapEmail(): EmailTemplate {
  return {
    subject: "3 things ShiftMD handles that spreadsheets can't",
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f8f9fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<div style="max-width:560px;margin:0 auto;padding:40px 20px;">
  <div style="background:white;border-radius:12px;padding:32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
    <h1 style="margin:0 0 16px;font-size:20px;color:#111;">Still scheduling manually?</h1>

    <p style="color:#333;font-size:15px;line-height:1.6;">
      Hey — quick follow-up. Here are three things urgent care admins love about ShiftMD:
    </p>

    <div style="margin:20px 0;">
      <div style="padding:16px;background:#f0f7ff;border-radius:8px;margin-bottom:12px;">
        <p style="margin:0;font-size:14px;"><strong>1. One-click AI scheduling</strong></p>
        <p style="margin:4px 0 0;color:#666;font-size:13px;">Upload your team, set preferences, and let AI generate a fair schedule in seconds. No more Sunday nights wrestling with Excel.</p>
      </div>
      <div style="padding:16px;background:#f0fdf4;border-radius:8px;margin-bottom:12px;">
        <p style="margin:0;font-size:14px;"><strong>2. Providers manage themselves</strong></p>
        <p style="margin:4px 0 0;color:#666;font-size:13px;">Your MDs, PAs, and NPs submit availability and swap shifts directly. You just approve — no group texts needed.</p>
      </div>
      <div style="padding:16px;background:#fefce8;border-radius:8px;">
        <p style="margin:0;font-size:14px;"><strong>3. Built for urgent care</strong></p>
        <p style="margin:4px 0 0;color:#666;font-size:13px;">Morning, Mid, Evening, On-Call — ShiftMD understands your shift types, coverage requirements, and provider roles out of the box.</p>
      </div>
    </div>

    <div style="text-align:center;margin:28px 0;">
      <a href="https://app.shiftmd.co/login?utm_source=email&utm_medium=drip&utm_campaign=demo_feature_recap" style="display:inline-block;background:#2563eb;color:white;font-size:15px;font-weight:600;padding:12px 32px;border-radius:8px;text-decoration:none;">
        Start free trial — 14 days, no card
      </a>
    </div>

    <p style="color:#333;font-size:14px;">
      — Zachary<br>
      <span style="color:#999;font-size:13px;">Founder, ShiftMD</span>
    </p>
  </div>
</div>
</body>
</html>`,
  };
}

function getSocialProofEmail(): EmailTemplate {
  return {
    subject: "How Valley Urgent Care saved 6 hours/month",
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f8f9fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<div style="max-width:560px;margin:0 auto;padding:40px 20px;">
  <div style="background:white;border-radius:12px;padding:32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
    <h1 style="margin:0 0 16px;font-size:20px;color:#111;">Your peers are already using AI scheduling</h1>

    <p style="color:#333;font-size:15px;line-height:1.6;">
      Hey — one more thing. Here's what clinic admins are saying after switching to ShiftMD:
    </p>

    <blockquote style="margin:20px 0;padding:16px 20px;border-left:3px solid #2563eb;background:#f8f9fa;border-radius:0 8px 8px 0;">
      <p style="margin:0;font-size:14px;color:#333;font-style:italic;">
        "I used to spend an entire Sunday building the schedule. Now I click one button and it's done in 30 seconds. The providers love submitting availability on their phones."
      </p>
      <p style="margin:8px 0 0;font-size:13px;color:#666;">— Clinic Admin, Arizona Urgent Care</p>
    </blockquote>

    <p style="color:#333;font-size:15px;line-height:1.6;">
      The average ShiftMD clinic saves <strong>6+ hours per month</strong> on scheduling. That's time back for patient care.
    </p>

    <div style="text-align:center;margin:28px 0;">
      <a href="https://app.shiftmd.co/login?utm_source=email&utm_medium=drip&utm_campaign=demo_social_proof" style="display:inline-block;background:#2563eb;color:white;font-size:15px;font-weight:600;padding:12px 32px;border-radius:8px;text-decoration:none;">
        Try it free for 14 days
      </a>
    </div>

    <p style="color:#666;font-size:14px;line-height:1.6;">
      Or just reply to this email — I'm happy to walk you through it personally.
    </p>

    <p style="color:#333;font-size:14px;">
      — Zachary<br>
      <span style="color:#999;font-size:13px;">Founder, ShiftMD</span>
    </p>
  </div>
</div>
</body>
</html>`,
  };
}

function getFinalNudgeEmail(): EmailTemplate {
  return {
    subject: "Last chance: your demo data will be cleared",
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f8f9fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<div style="max-width:560px;margin:0 auto;padding:40px 20px;">
  <div style="background:white;border-radius:12px;padding:32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
    <h1 style="margin:0 0 16px;font-size:20px;color:#111;">Your ShiftMD trial is waiting</h1>

    <p style="color:#333;font-size:15px;line-height:1.6;">
      Hey — it's been a week since you tried the ShiftMD demo. I wanted to check in one last time.
    </p>

    <p style="color:#333;font-size:15px;line-height:1.6;">
      If scheduling is still a headache at your clinic, ShiftMD can fix that in about 10 minutes:
    </p>

    <ol style="color:#333;font-size:14px;line-height:1.8;padding-left:20px;">
      <li>Sign up (30 seconds)</li>
      <li>Add your team members (2 minutes)</li>
      <li>Generate your first AI schedule (instant)</li>
      <li>Invite your providers (they set up in 1 minute each)</li>
    </ol>

    <div style="text-align:center;margin:28px 0;">
      <a href="https://app.shiftmd.co/login?utm_source=email&utm_medium=drip&utm_campaign=demo_final_nudge" style="display:inline-block;background:#2563eb;color:white;font-size:15px;font-weight:600;padding:12px 32px;border-radius:8px;text-decoration:none;">
        Start your free trial
      </a>
    </div>

    <p style="color:#666;font-size:14px;line-height:1.6;">
      If ShiftMD isn't a fit, no worries at all — this is my last email. But if you have questions or want a quick walkthrough, just hit reply.
    </p>

    <p style="color:#333;font-size:14px;">
      — Zachary<br>
      <span style="color:#999;font-size:13px;">Founder, ShiftMD</span>
    </p>
  </div>
</div>
</body>
</html>`,
  };
}

// ── Resend API helper ──
async function sendEmail(to: string, template: EmailTemplate): Promise<boolean> {
  const resendApiKey = Deno.env.get("RESEND_API_KEY");
  if (!resendApiKey) {
    console.error("[send-demo-emails] RESEND_API_KEY not set");
    return false;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `${FROM_NAME} <${FROM_EMAIL}>`,
        to: [to],
        subject: template.subject,
        html: template.html,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("[send-demo-emails] Resend API error:", err);
      return false;
    }

    return true;
  } catch (err) {
    console.error("[send-demo-emails] Failed to send:", err);
    return false;
  }
}

// ── Schedule follow-up emails using pg_cron or a simple delay queue ──
// For now, we store scheduled emails in a table and process them via cron
async function scheduleFollowUps(
  supabase: ReturnType<typeof createClient>,
  email: string,
  capturedAt: string
) {
  const baseTime = new Date(capturedAt);

  const followUps = [
    { delay_hours: 24, email_type: "feature_recap" },
    { delay_hours: 72, email_type: "social_proof" },
    { delay_hours: 168, email_type: "final_nudge" }, // 7 days
  ];

  const rows = followUps.map((f) => ({
    email,
    email_type: f.email_type,
    scheduled_at: new Date(baseTime.getTime() + f.delay_hours * 60 * 60 * 1000).toISOString(),
    sent: false,
  }));

  const { error } = await supabase.from("demo_email_queue").upsert(rows, {
    onConflict: "email,email_type",
  });

  if (error) {
    console.error("[send-demo-emails] Failed to schedule follow-ups:", error);
  }
}

// ── Main handler ──
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const { action, ...body } = await req.json();

    // ── CAPTURE: New email captured from demo user ──
    if (action === "capture") {
      const { email, context, demo_actions = [], captured_at } = body;
      if (!email) throw new Error("Email is required");

      console.log(`[send-demo-emails] Email captured: ${email}, context: ${context}`);

      // Send welcome email immediately
      const actions = demo_actions.map((a: { action: string }) => a.action);
      const welcome = getWelcomeEmail(context, actions);
      const sent = await sendEmail(email, welcome);

      // Schedule follow-up emails
      await scheduleFollowUps(supabase, email, captured_at || new Date().toISOString());

      // Store the lead
      await supabase.from("demo_leads").upsert({
        email,
        capture_context: context,
        demo_actions,
        captured_at: captured_at || new Date().toISOString(),
        welcome_sent: sent,
      }, { onConflict: "email" });

      return new Response(
        JSON.stringify({ success: true, welcome_sent: sent }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── PROCESS: Send scheduled follow-up emails (called by cron) ──
    if (action === "process_queue") {
      const now = new Date().toISOString();

      const { data: pendingEmails, error: fetchErr } = await supabase
        .from("demo_email_queue")
        .select("*")
        .eq("sent", false)
        .lte("scheduled_at", now)
        .limit(50);

      if (fetchErr) throw fetchErr;
      if (!pendingEmails || pendingEmails.length === 0) {
        return new Response(
          JSON.stringify({ success: true, processed: 0 }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Check which leads have already converted (signed up with real account)
      const emails = [...new Set(pendingEmails.map((e: any) => e.email))];
      const { data: existingUsers } = await supabase.auth
        .admin.listUsers({ perPage: 1000 });

      const convertedEmails = new Set(
        (existingUsers?.users || [])
          .filter((u: any) => u.email && u.email !== "demo@shifmd.com")
          .map((u: any) => u.email.toLowerCase())
      );

      let processed = 0;
      for (const item of pendingEmails) {
        // Skip if user already converted
        if (convertedEmails.has(item.email.toLowerCase())) {
          await supabase.from("demo_email_queue")
            .update({ sent: true, skipped_reason: "converted" })
            .eq("id", item.id);
          continue;
        }

        let template: EmailTemplate;
        switch (item.email_type) {
          case "feature_recap":
            template = getFeatureRecapEmail();
            break;
          case "social_proof":
            template = getSocialProofEmail();
            break;
          case "final_nudge":
            template = getFinalNudgeEmail();
            break;
          default:
            continue;
        }

        const sent = await sendEmail(item.email, template);
        await supabase.from("demo_email_queue")
          .update({ sent: true, sent_at: sent ? new Date().toISOString() : null })
          .eq("id", item.id);

        if (sent) processed++;
      }

      return new Response(
        JSON.stringify({ success: true, processed }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (err: any) {
    console.error("[send-demo-emails] Error:", err);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
