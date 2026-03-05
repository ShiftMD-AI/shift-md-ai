import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

serve(async () => {
  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  // Check if demo user exists
  const { data: existing } = await supabaseAdmin.auth.admin.listUsers();
  const demoExists = existing?.users?.some((u) => u.email === "demo@shifmd.com");

  if (demoExists) {
    return new Response(JSON.stringify({ message: "Demo user already exists" }), {
      headers: { "Content-Type": "application/json" },
    });
  }

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: "demo@shifmd.com",
    password: "demo1234",
    email_confirm: true,
    user_metadata: { display_name: "Demo Admin" },
  });

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 400 });
  }

  // Mark as demo in profiles
  await supabaseAdmin.from("profiles").update({ is_demo: true }).eq("user_id", data.user.id);

  return new Response(JSON.stringify({ message: "Demo user created", id: data.user.id }), {
    headers: { "Content-Type": "application/json" },
  });
});
