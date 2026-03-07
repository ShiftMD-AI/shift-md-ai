import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const logStep = (step: string, details?: unknown) => {
  const d = details ? ` - ${JSON.stringify(details)}` : "";
  console.log(`[STRIPE-WEBHOOK] ${step}${d}`);
};

// Map Stripe price IDs → plan_tier values stored in DB.
const PRICE_TO_TIER: Record<string, string> = {
  "price_1T7f1ZDVSOvzkSzuvprGqfnS": "small",       // Small Clinic - $49/mo
  "price_1T7f3gDVSOvzkSzu90wWy0Py": "growing",      // Growing Clinic - $79/mo
  "price_1T7f4lDVSOvzkSzuw09c2nyf": "mid",           // Mid Size - $119/mo
  "price_1T7f6UDVSOvzkSzudaJVck5O": "large",         // Large Group - $169/mo
  "price_1T7f7YDVSOvzkSzurT2mkqrW": "enterprise",    // Enterprise - $219/mo
};

// Add-on price IDs (not plan tiers, tracked separately)
const ADDON_PRICE_IDS: Record<string, string> = {
  "price_1T85SYDVSOvzkSzu1wQfXwTn": "add_user",      // Additional Staff - $12/mo
  "price_1T7f8RDVSOvzkSzuJeeelUWq": "add_location",  // Additional Location - $99/mo
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  if (!stripeKey) {
    return new Response(JSON.stringify({ error: "STRIPE_SECRET_KEY not set" }), {
      status: 500,
      headers: corsHeaders,
    });
  }

  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SIGNING_SECRET");
  if (!webhookSecret) {
    return new Response(JSON.stringify({ error: "STRIPE_WEBHOOK_SIGNING_SECRET not set" }), {
      status: 500,
      headers: corsHeaders,
    });
  }

  const stripe = new Stripe(stripeKey, { apiVersion: "2026-02-25.clover" });

  const body = await req.text();
  const sig = req.headers.get("stripe-signature");
  if (!sig) {
    return new Response(JSON.stringify({ error: "Missing stripe-signature header" }), {
      status: 400,
      headers: corsHeaders,
    });
  }

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig, webhookSecret);
  } catch (err) {
    logStep("Signature verification failed", { error: (err as Error).message });
    return new Response(JSON.stringify({ error: "Invalid signature" }), {
      status: 400,
      headers: corsHeaders,
    });
  }

  logStep("Event received", { type: event.type, id: event.id });

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  // Helper: resolve customer email from a Stripe customer ID
  const getCustomerEmail = async (customerId: string): Promise<string | null> => {
    const customer = await stripe.customers.retrieve(customerId);
    if (customer.deleted) return null;
    return (customer as Stripe.Customer).email ?? null;
  };

  // Helper: map a product name to our plan_tier enum
  const tierFromProductName = (name: string): string | null => {
    const lower = name.toLowerCase();
    if (lower.includes("enterprise")) return "enterprise";
    if (lower.includes("large")) return "large";
    if (lower.includes("mid")) return "mid";
    if (lower.includes("growing")) return "growing";
    if (lower.includes("small")) return "small";
    return null;
  };

  try {
    switch (event.type) {
      // ── Checkout completed (first payment or subscription start) ──
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const email = session.customer_email ?? (session.customer ? await getCustomerEmail(session.customer as string) : null);
        if (!email) {
          logStep("No email found on checkout session");
          break;
        }

        logStep("Checkout completed", { email, mode: session.mode });

        // Determine tier from the subscription's product
        let tier: string | null = null;
        if (session.subscription) {
          const sub = await stripe.subscriptions.retrieve(session.subscription as string, {
            expand: ["items.data.price.product"],
          });
          const product = sub.items.data[0]?.price?.product as Stripe.Product | undefined;
          if (product) {
            tier = PRICE_TO_TIER[sub.items.data[0].price.id] ?? tierFromProductName(product.name);
          }
        }

        const { error } = await supabaseAdmin
          .from("profiles")
          .update({
            subscription_status: "active",
            ...(tier ? { plan_tier: tier } : {}),
          })
          .eq("display_name", email)  // fallback: match by email stored in display_name
          ;

        // Try matching by user email via auth
        if (error) {
          logStep("Profile update via display_name failed, trying auth lookup");
        }

        // More reliable: look up user by email in auth, then update profile
        const { data: users } = await supabaseAdmin.auth.admin.listUsers();
        const matchedUser = users?.users?.find((u) => u.email === email);
        if (matchedUser) {
          await supabaseAdmin
            .from("profiles")
            .update({
              subscription_status: "active",
              ...(tier ? { plan_tier: tier } : {}),
            })
            .eq("user_id", matchedUser.id);
          logStep("Profile updated to active", { userId: matchedUser.id, tier });
        } else {
          logStep("No matching user found for email", { email });
        }
        break;
      }

      // ── Invoice paid (recurring payment success) ──
      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        const email = invoice.customer_email;
        if (!email) break;

        const { data: users } = await supabaseAdmin.auth.admin.listUsers();
        const matchedUser = users?.users?.find((u) => u.email === email);
        if (matchedUser) {
          await supabaseAdmin
            .from("profiles")
            .update({ subscription_status: "active" })
            .eq("user_id", matchedUser.id);
          logStep("Invoice paid – status set to active", { userId: matchedUser.id });
        }
        break;
      }

      // ── Invoice payment failed ──
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const email = invoice.customer_email;
        if (!email) break;

        const { data: users } = await supabaseAdmin.auth.admin.listUsers();
        const matchedUser = users?.users?.find((u) => u.email === email);
        if (matchedUser) {
          await supabaseAdmin
            .from("profiles")
            .update({ subscription_status: "past_due" })
            .eq("user_id", matchedUser.id);
          logStep("Invoice payment failed – status set to past_due", { userId: matchedUser.id });
        }
        break;
      }

      // ── Subscription deleted (canceled) ──
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const email = await getCustomerEmail(sub.customer as string);
        if (!email) break;

        const { data: users } = await supabaseAdmin.auth.admin.listUsers();
        const matchedUser = users?.users?.find((u) => u.email === email);
        if (matchedUser) {
          await supabaseAdmin
            .from("profiles")
            .update({ subscription_status: "canceled" })
            .eq("user_id", matchedUser.id);
          logStep("Subscription deleted – status set to canceled", { userId: matchedUser.id });
        }
        break;
      }

      // ── Subscription updated (e.g. plan change, trial end) ──
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const email = await getCustomerEmail(sub.customer as string);
        if (!email) break;

        const { data: users } = await supabaseAdmin.auth.admin.listUsers();
        const matchedUser = users?.users?.find((u) => u.email === email);
        if (!matchedUser) break;

        let newStatus: string;
        switch (sub.status) {
          case "active":
            newStatus = "active";
            break;
          case "past_due":
            newStatus = "past_due";
            break;
          case "canceled":
          case "unpaid":
            newStatus = "canceled";
            break;
          case "trialing":
            newStatus = "trialing";
            break;
          default:
            newStatus = "none";
        }

        // Determine tier
        let tier: string | null = null;
        if (sub.items.data.length > 0) {
          const priceId = sub.items.data[0].price.id;
          tier = PRICE_TO_TIER[priceId] ?? null;
          if (!tier) {
            const product = await stripe.products.retrieve(sub.items.data[0].price.product as string);
            tier = tierFromProductName(product.name);
          }
        }

        await supabaseAdmin
          .from("profiles")
          .update({
            subscription_status: newStatus,
            ...(tier ? { plan_tier: tier } : {}),
          })
          .eq("user_id", matchedUser.id);
        logStep("Subscription updated", { userId: matchedUser.id, newStatus, tier });
        break;
      }

      default:
        logStep("Unhandled event type", { type: event.type });
    }
  } catch (err) {
    logStep("Error processing event", { error: (err as Error).message });
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: corsHeaders,
    });
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
