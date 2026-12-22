import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = "https://ulandlc1990.github.io";
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond(405, { error: "Method not allowed" });

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization) return respond(401, { error: "Sign in required" });

    const url = Deno.env.get("SUPABASE_URL");
    const publishableKeys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
    const publishableKey = Deno.env.get("SUPABASE_ANON_KEY") || publishableKeys.default;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || secretKeys.default;
    if (!url || !publishableKey || !serviceKey) return respond(500, { error: "Server configuration is incomplete" });

    const userClient = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { headers: { Authorization: authorization } }
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData.user) return respond(401, { error: "Sign in required" });

    const { data: isAdmin, error: adminError } = await userClient.rpc("is_app_admin");
    if (adminError || isAdmin !== true) return respond(403, { error: "Administrator approval required" });

    const payload = await req.json();
    const email = String(payload?.email || "").trim().toLowerCase();
    const enabled = payload?.enabled;
    if (!email || typeof enabled !== "boolean") return respond(400, { error: "Invalid request" });

    const adminClient = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
    const { data: accessRow, error: accessLookupError } = await adminClient
      .from("app_access")
      .select("email")
      .eq("email", email)
      .maybeSingle();
    if (accessLookupError) return respond(500, { error: "Could not read access request" });
    if (!accessRow) return respond(404, { error: "Access request not found" });

    if (enabled) {
      let targetUser = null;
      const perPage = 100;
      for (let page = 1; page <= 100; page++) {
        const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage });
        if (error) return respond(500, { error: "Could not locate registered account" });
        targetUser = data.users.find((item) => String(item.email || "").toLowerCase() === email) || null;
        if (targetUser || data.users.length < perPage) break;
      }
      if (!targetUser) return respond(409, { error: "The account must register before approval" });

      const { error: confirmError } = await adminClient.auth.admin.updateUserById(
        targetUser.id,
        { email_confirm: true }
      );
      if (confirmError) return respond(500, { error: "Could not confirm the registered email" });
    }

    const { data: updatedRows, error: updateError } = await adminClient
      .from("app_access")
      .update({
        enabled,
        status: enabled ? "approved" : "rejected",
        updated_at: new Date().toISOString()
      })
      .eq("email", email)
      .select("email");
    if (updateError || !updatedRows?.length) return respond(500, { error: "Could not update access" });

    return respond(200, { ok: true });
  } catch {
    return respond(500, { error: "Unexpected server error" });
  }
});
