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
  // Monthly prices (live)
  "price_1TFHBdD7YDZy2J7KZFyXJvMp": "small",       // Small Clinic - $49/mo
  "price_1TFHBcD7YDZy2J7KTUcEtpJW": "growing",      // Growing Clinic - $79/mo
  "price_1TFHBdD7YDZy2J7KUXPnD5st": "mid",           // Mid Size - $119/mo
  "price_1TFHBdD7YDZy2J7KHleg7w0x": "large",         // Large Group - $169/mo
  "price_1TFHBgD7YDZy2J7KF7hvwOdj": "enterprise",    // Enterprise - $219/mo
  // Annual prices (10 months for 12 — ~17% savings)
  "price_1TFRVyD7YDZy2J7K8H7cvVyt": "small",       // Small Clinic - $490/yr
  "price_1TFRVzD7YDZy2J7K8xMVae6l": "growing",      // Growing Clinic - $790/yr
  "price_1TFRW0D7YDZy2J7KxMTJSi94": "mid",           // Mid Size - $1,190/yr
  "price_1TFRW1D7YDZy2J7KGvNYHFKc": "large",         // Large Group - $1,690/yr
  "price_1TFRW2D7YDZy2J7KpJCCjB7n": "enterprise",    // Enterprise - $2,190/yr
};

// Add-on price IDs (live)
const ADDON_PRICES: Record<string, string> = {
  "price_1TFHBhD7YDZy2J7KknwCunpk": "add_user",      // Additional Staff - $12/mo
  "price_1TFHBeD7YDZy2J7KjImpKVnt": "add_location",  // Additional Location - $99/mo
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  if (!stripeKey) {
    return new Response(JSON.stringify({ error: "STRIPE_SECRET_KEY not set" }), {
      status: 500, headers: corsHeaders,
    });
  }

  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SIGNING_SECRET");
  if (!webhookSecret) {
    return new Response(JSON.stringify({ error: "STRIPE_WEBHOOK_SIGNING_SECRET not set" }), {
      status: 500, headers: corsHeaders,
    });
  }

  const stripe = new Stripe(stripeKey, { apiVersion: "2026-02-25.clover" });

  const body = await req.text();
  const sig = req.headers.get("stripe-signature");
  if (!sig) {
    return new Response(JSON.stringify({ error: "Missing stripe-signature header" }), {
      status: 400, headers: corsHeaders,
    });
  }

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig, webhookSecret);
  } catch (err) {
    logStep("Signature verification failed", { error: (err as Error).message });
    return new Response(JSON.stringify({ error: "Invalid signature" }), {
      status: 400, headers: corsHeaders,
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

  // Helper: find Supabase user by email
  const findUserByEmail = async (email: string) => {
    const { data: users } = await supabaseAdmin.auth.admin.listUsers();
    return users?.users?.find((u) => u.email === email) ?? null;
  };

  // Helper: get user's organization ID
  const getUserOrgId = async (userId: string): Promise<string | null> => {
    const { data } = await supabaseAdmin
      .from("user_roles")
      .select("organization_id")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle();
    return data?.organization_id ?? null;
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

  // Helper: check if a subscription item is an add-on
  const isAddonPrice = (priceId: string): boolean => priceId in ADDON_PRICES;

  // Helper: upsert add-on record
  const upsertAddon = async (
    userId: string,
    orgId: string,
    addonType: string,
    stripeSubId: string,
    stripePriceId: string,
    quantity: number,
    status: string,
  ) => {
    // Check if exists
    const { data: existing } = await supabaseAdmin
      .from("subscription_addons")
      .select("id")
      .eq("organization_id", orgId)
      .eq("stripe_subscription_id", stripeSubId)
      .eq("addon_type", addonType)
      .maybeSingle();

    if (existing) {
      await supabaseAdmin
        .from("subscription_addons")
        .update({ quantity, status, updated_at: new Date().toISOString() })
        .eq("id", existing.id);
      logStep("Add-on updated", { addonType, quantity, status });
    } else {
      await supabaseAdmin
        .from("subscription_addons")
        .insert({
          organization_id: orgId,
          user_id: userId,
          addon_type: addonType,
          stripe_subscription_id: stripeSubId,
          stripe_price_id: stripePriceId,
          quantity,
          status,
        });
      logStep("Add-on inserted", { addonType, quantity, status });
    }
  };

  // Helper: process all subscription items (plan + add-ons)
  const processSubscriptionItems = async (
    sub: Stripe.Subscription,
    userId: string,
    status: string,
  ) => {
    const orgId = await getUserOrgId(userId);
    let tier: string | null = null;

    for (const item of sub.items.data) {
      const priceId = item.price.id;
      const quantity = item.quantity ?? 1;

      if (isAddonPrice(priceId)) {
        // It's an add-on
        if (orgId) {
          await upsertAddon(
            userId, orgId, ADDON_PRICES[priceId],
            sub.id, priceId, quantity, status,
          );
        }
      } else {
        // It's a plan tier
        tier = PRICE_TO_TIER[priceId] ?? null;
        if (!tier) {
          // Fallback to product name
          try {
            const product = await stripe.products.retrieve(item.price.product as string);
            tier = tierFromProductName(product.name);
          } catch { /* ignore */ }
        }
      }
    }

    return tier;
  };

  try {
    switch (event.type) {
      // ── Checkout completed ──
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const email = session.customer_email ??
          (session.customer ? await getCustomerEmail(session.customer as string) : null);
        if (!email) { logStep("No email found on checkout session"); break; }

        logStep("Checkout completed", { email, mode: session.mode });

        const matchedUser = await findUserByEmail(email);
        if (!matchedUser) { logStep("No matching user found", { email }); break; }

        let tier: string | null = null;
        if (session.subscription) {
          const sub = await stripe.subscriptions.retrieve(session.subscription as string, {
            expand: ["items.data.price.product"],
          });
          tier = await processSubscriptionItems(sub, matchedUser.id, "active");
        }

        await supabaseAdmin
          .from("profiles")
          .update({
            subscription_status: "active",
            ...(tier ? { plan_tier: tier } : {}),
            last_stripe_sync: new Date().toISOString(),
          })
          .eq("user_id", matchedUser.id);
        logStep("Profile updated to active", { userId: matchedUser.id, tier });
        break;
      }

      // ── Invoice paid ──
      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        const email = invoice.customer_email;
        if (!email) break;

        const matchedUser = await findUserByEmail(email);
        if (!matchedUser) break;

        // Also sync add-ons + plan tier from the subscription
        let tier: string | null = null;
        if (invoice.subscription) {
          const sub = await stripe.subscriptions.retrieve(invoice.subscription as string);
          tier = await processSubscriptionItems(sub, matchedUser.id, "active");
        }

        await supabaseAdmin
          .from("profiles")
          .update({
            subscription_status: "active",
            ...(tier ? { plan_tier: tier } : {}),
            last_stripe_sync: new Date().toISOString(),
          })
          .eq("user_id", matchedUser.id);
        logStep("Invoice paid – status set to active", { userId: matchedUser.id, tier });
        break;
      }

      // ── Invoice payment failed ──
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const email = invoice.customer_email;
        if (!email) break;

        const matchedUser = await findUserByEmail(email);
        if (matchedUser) {
          await supabaseAdmin
            .from("profiles")
            .update({ subscription_status: "past_due" })
            .eq("user_id", matchedUser.id);
          logStep("Invoice payment failed – past_due", { userId: matchedUser.id });
        }
        break;
      }

      // ── Subscription deleted ──
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const email = await getCustomerEmail(sub.customer as string);
        if (!email) break;

        const matchedUser = await findUserByEmail(email);
        if (!matchedUser) break;

        // Cancel any add-ons tied to this subscription
        const orgId = await getUserOrgId(matchedUser.id);
        if (orgId) {
          await supabaseAdmin
            .from("subscription_addons")
            .update({ status: "canceled", updated_at: new Date().toISOString() })
            .eq("organization_id", orgId)
            .eq("stripe_subscription_id", sub.id);
          logStep("Add-ons canceled for deleted subscription", { subId: sub.id });
        }

        await supabaseAdmin
          .from("profiles")
          .update({
            subscription_status: "canceled",
            last_stripe_sync: new Date().toISOString(),
          })
          .eq("user_id", matchedUser.id);
        logStep("Subscription deleted – canceled", { userId: matchedUser.id });
        break;
      }

      // ── Subscription updated ──
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const email = await getCustomerEmail(sub.customer as string);
        if (!email) break;

        const matchedUser = await findUserByEmail(email);
        if (!matchedUser) break;

        let newStatus: string;
        switch (sub.status) {
          case "active": newStatus = "active"; break;
          case "past_due": newStatus = "past_due"; break;
          case "canceled": case "unpaid": newStatus = "canceled"; break;
          case "trialing": newStatus = "trialing"; break;
          default: newStatus = "none";
        }

        const tier = await processSubscriptionItems(sub, matchedUser.id, newStatus);

        await supabaseAdmin
          .from("profiles")
          .update({
            subscription_status: newStatus,
            ...(tier ? { plan_tier: tier } : {}),
            last_stripe_sync: new Date().toISOString(),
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
      status: 500, headers: corsHeaders,
    });
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
