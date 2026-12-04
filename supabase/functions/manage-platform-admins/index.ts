import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = [
  "https://lumo-school-mu.vercel.app",
  "https://lumo-school-matengbeh-innovation.vercel.app",
  "https://lumo-school-git-feat-platform-foundation-matengbeh-innovation.vercel.app",
];

function isAllowedOrigin(origin: string) {
  return allowedOrigins.includes(origin)
    || /^https:\/\/lumo-school-[a-z0-9-]+-matengbeh-innovation\.vercel\.app$/.test(origin);
}

function corsHeaders(origin: string) {
  return {
    ...(origin && isAllowedOrigin(origin) ? { "Access-Control-Allow-Origin": origin, "Vary": "Origin" } : {}),
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
  };
}

function json(body: unknown, status = 200, origin = "") {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin") || "";
  if (origin && !isAllowedOrigin(origin)) return json({ error: "Origin not allowed" }, 403);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Authentication required" }, 401, origin);

    const url = Deno.env.get("SUPABASE_URL")!;
    const publishableKeys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
    const anonKey = publishableKeys.default || Deno.env.get("SUPABASE_ANON_KEY");
    const secretKey = secretKeys.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !secretKey) return json({ error: "Server configuration missing" }, 500, origin);

    const callerClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: callerData, error: callerError } = await callerClient.auth.getUser(token);
    if (callerError || !callerData.user) return json({ error: "Invalid session" }, 401, origin);
    const callerRole = callerData.user.app_metadata?.platform_role;
    if (!["founder", "super_admin"].includes(callerRole)) {
      return json({ error: "Founder authority required" }, 403, origin);
    }

    const admin = createClient(url, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const body = await req.json();
    const action = body?.action;
    const email = String(body?.email || "").trim().toLowerCase();

    if (action === "list") {
      const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      if (error) throw error;
      const admins = (data.users || [])
        .filter((u) => u.app_metadata?.platform_role === "platform_admin")
        .map((u) => ({ id: u.id, email: u.email, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at }));
      return json({ admins }, 200, origin);
    }

    if (!["grant", "revoke"].includes(action) || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ error: "Action or email invalid" }, 400, origin);
    }

    const { data: usersData, error: usersError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (usersError) throw usersError;
    const target = (usersData.users || []).find((u) => (u.email || "").toLowerCase() === email);
    if (!target) return json({ error: "Aucun compte avec cette adresse. La personne doit d’abord créer son compte LUMO SCHOOL." }, 404, origin);

    const currentRole = target.app_metadata?.platform_role;
    if (currentRole === "founder" || currentRole === "super_admin") {
      return json({ error: "Le rôle Fondateur ne peut pas être modifié depuis cette fonction." }, 403, origin);
    }

    let nextMetadata: Record<string, unknown>;
    if (action === "grant") {
      nextMetadata = { ...(target.app_metadata || {}), platform_role: "platform_admin" };
    } else {
      const { platform_role: _removed, ...rest } = target.app_metadata || {};
      nextMetadata = rest;
    }

    const { data: updated, error: updateError } = await admin.auth.admin.updateUserById(target.id, {
      app_metadata: nextMetadata,
    });
    if (updateError) throw updateError;

    const { error: auditError } = await admin.from("platform_audit_logs").insert({
      actor_user_id: callerData.user.id,
      action: action === "grant" ? "platform_admin.granted" : "platform_admin.revoked",
      entity_type: "auth_user",
      entity_id: target.id,
      metadata: { email, previous_role: currentRole || null, next_role: action === "grant" ? "platform_admin" : null },
    });
    if (auditError) {
      const { error: rollbackError } = await admin.auth.admin.updateUserById(target.id, {
        app_metadata: target.app_metadata || {},
      });
      if (rollbackError) {
        throw new Error("Audit logging failed and the role rollback could not be confirmed. Manual security review is required.");
      }
      return json({ error: "Role change cancelled because the audit log could not be recorded." }, 500, origin);
    }

    return json({
      success: true,
      user: { id: updated.user.id, email: updated.user.email, platform_role: updated.user.app_metadata?.platform_role || null },
      message: action === "grant"
        ? "Rôle Administrateur plateforme attribué. La personne devra actualiser sa session."
        : "Rôle Administrateur plateforme retiré.",
    }, 200, origin);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unexpected error" }, 500, origin);
  }
});
