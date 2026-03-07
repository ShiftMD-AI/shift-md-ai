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
  console.log(`[SYNC-SUBSCRIPTIONS] ${step}${d}`);
};

// Price → tier mapping (must match stripe-webhook)
const PRICE_TO_TIER: Record<string, string> = {
  "price_1T7f1ZDVSOvzkSzuvprGqfnS": "small",
  "price_1T7f3gDVSOvzkSzu90wWy0Py": "growing",
  "price_1T7f4lDVSOvzkSzuw09c2nyf": "mid",
  "price_1T7f6UDVSOvzkSzudaJVck5O": "large",
  "price_1T7f7YDVSOvzkSzurT2mkqrW": "enterprise",
};

const ADDON_PRICES: Record<string, string> = {
  "price_1T85SYDVSOvzkSzu1wQfXwTn": "add_user",
  "price_1T7f8RDVSOvzkSzuJeeelUWq": "add_location",
};

const tierFromProductName = (name: string): string | null => {
  const lower = name.toLowerCase();
  if (lower.includes("enterprise")) return "enterprise";
  if (lower.includes("large")) return "large";
  if (lower.includes("mid")) return "mid";
  if (lower.includes("growing")) return "growing";
  if (lower.includes("small")) return "small";
  return null;
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Allow calling with a service key or from a cron job
  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  if (!stripeKey) {
    return new Response(JSON.stringify({ error: "STRIPE_SECRET_KEY not set" }), {
      status: 500, headers: corsHeaders,
    });
  }

  const stripe = new Stripe(stripeKey, { apiVersion: "2026-02-25.clover" });
  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  logStep("Nightly sync started");

  const syncResults = { checked: 0, updated: 0, addonsUpdated: 0, errors: 0 };

  try {
    // Get all users with profiles
    const { data: users } = await supabaseAdmin.auth.admin.listUsers();
    if (!users?.users) {
      logStep("No users found");
      return new Response(JSON.stringify({ ...syncResults, message: "No users" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    for (const user of users.users) {
      if (!user.email) continue;
      syncResults.checked++;

      try {
        // Look up Stripe customer
        const customers = await stripe.customers.list({ email: user.email, limit: 1 });
        if (customers.data.length === 0) {
          // No Stripe customer — ensure profile reflects no subscription
          const { data: profile } = await supabaseAdmin
            .from("profiles")
            .select("subscription_status")
            .eq("user_id", user.id)
            .maybeSingle();

          if (profile && profile.subscription_status !== "none" && profile.subscription_status !== "trialing") {
            await supabaseAdmin
              .from("profiles")
              .update({
                subscription_status: "none",
                plan_tier: null,
                last_stripe_sync: new Date().toISOString(),
              })
              .eq("user_id", user.id);
            logStep("Corrected to none (no Stripe customer)", { email: user.email });
            syncResults.updated++;
          }
          continue;
        }

        const customerId = customers.data[0].id;

        // Get all active subscriptions for this customer
        const subscriptions = await stripe.subscriptions.list({
          customer: customerId,
          limit: 10,
        });

        let hasActiveSub = false;
        let currentTier: string | null = null;
        let currentStatus = "none";
        const activeAddons: Array<{ type: string; subId: string; priceId: string; qty: number; status: string }> = [];

        for (const sub of subscriptions.data) {
          const subStatus = sub.status === "active" ? "active"
            : sub.status === "past_due" ? "past_due"
            : sub.status === "trialing" ? "trialing"
            : sub.status === "canceled" || sub.status === "unpaid" ? "canceled"
            : "none";

          for (const item of sub.items.data) {
            const priceId = item.price.id;
            const quantity = item.quantity ?? 1;

            if (priceId in ADDON_PRICES) {
              activeAddons.push({
                type: ADDON_PRICES[priceId],
                subId: sub.id,
                priceId,
                qty: quantity,
                status: subStatus,
              });
            } else if (priceId in PRICE_TO_TIER) {
              if (sub.status === "active" || sub.status === "trialing") {
                hasActiveSub = true;
                currentTier = PRICE_TO_TIER[priceId];
                currentStatus = subStatus;
              } else if (!hasActiveSub) {
                currentStatus = subStatus;
                currentTier = PRICE_TO_TIER[priceId];
              }
            } else {
              // Fallback: check product name
              try {
                const product = await stripe.products.retrieve(item.price.product as string);
                const tier = tierFromProductName(product.name);
                if (tier) {
                  if (sub.status === "active" || sub.status === "trialing") {
                    hasActiveSub = true;
                    currentTier = tier;
                    currentStatus = subStatus;
                  }
                }
              } catch { /* ignore */ }
            }
          }
        }

        if (!hasActiveSub && subscriptions.data.length === 0) {
          currentStatus = "none";
        }

        // Update profile
        const { data: profile } = await supabaseAdmin
          .from("profiles")
          .select("subscription_status, plan_tier")
          .eq("user_id", user.id)
          .maybeSingle();

        if (profile) {
          const needsUpdate =
            profile.subscription_status !== currentStatus ||
            profile.plan_tier !== currentTier;

          if (needsUpdate) {
            await supabaseAdmin
              .from("profiles")
              .update({
                subscription_status: currentStatus,
                plan_tier: currentTier,
                last_stripe_sync: new Date().toISOString(),
              })
              .eq("user_id", user.id);
            logStep("Profile corrected", {
              email: user.email,
              from: { status: profile.subscription_status, tier: profile.plan_tier },
              to: { status: currentStatus, tier: currentTier },
            });
            syncResults.updated++;
          } else {
            // Just stamp the sync time
            await supabaseAdmin
              .from("profiles")
              .update({ last_stripe_sync: new Date().toISOString() })
              .eq("user_id", user.id);
          }
        }

        // Sync add-ons
        const { data: roleData } = await supabaseAdmin
          .from("user_roles")
          .select("organization_id")
          .eq("user_id", user.id)
          .limit(1)
          .maybeSingle();

        if (roleData?.organization_id) {
          const orgId = roleData.organization_id;

          // Get existing add-ons for this org
          const { data: existingAddons } = await supabaseAdmin
            .from("subscription_addons")
            .select("id, addon_type, stripe_subscription_id, quantity, status")
            .eq("organization_id", orgId);

          // Upsert active add-ons from Stripe
          for (const addon of activeAddons) {
            const existing = existingAddons?.find(
              (e) => e.stripe_subscription_id === addon.subId && e.addon_type === addon.type
            );

            if (existing) {
              if (existing.quantity !== addon.qty || existing.status !== addon.status) {
                await supabaseAdmin
                  .from("subscription_addons")
                  .update({
                    quantity: addon.qty,
                    status: addon.status,
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", existing.id);
                syncResults.addonsUpdated++;
              }
            } else {
              await supabaseAdmin
                .from("subscription_addons")
                .insert({
                  organization_id: orgId,
                  user_id: user.id,
                  addon_type: addon.type,
                  stripe_subscription_id: addon.subId,
                  stripe_price_id: addon.priceId,
                  quantity: addon.qty,
                  status: addon.status,
                });
              syncResults.addonsUpdated++;
            }
          }

          // Mark add-ons as canceled if they no longer exist in Stripe
          for (const existing of existingAddons ?? []) {
            if (existing.status === "active") {
              const stillActive = activeAddons.some(
                (a) => a.subId === existing.stripe_subscription_id && a.type === existing.addon_type
              );
              if (!stillActive) {
                await supabaseAdmin
                  .from("subscription_addons")
                  .update({ status: "canceled", updated_at: new Date().toISOString() })
                  .eq("id", existing.id);
                syncResults.addonsUpdated++;
                logStep("Add-on marked canceled (not in Stripe)", {
                  addonType: existing.addon_type,
                  subId: existing.stripe_subscription_id,
                });
              }
            }
          }
        }
      } catch (err) {
        logStep("Error syncing user", { email: user.email, error: (err as Error).message });
        syncResults.errors++;
      }
    }

    logStep("Nightly sync completed", syncResults);

    return new Response(JSON.stringify(syncResults), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    logStep("Fatal error", { error: (err as Error).message });
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500, headers: corsHeaders,
    });
  }
});
