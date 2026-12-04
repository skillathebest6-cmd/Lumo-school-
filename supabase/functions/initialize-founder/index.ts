import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = [
  "https://lumo-school-mu.vercel.app",
  "https://lumo-school-matengbeh-innovation.vercel.app",
  "https://lumo-school-git-feat-platform-foundation-matengbeh-innovation.vercel.app",
];

function allowed(origin: string) {
  return allowedOrigins.includes(origin)
    || /^https:\/\/lumo-school-[a-z0-9-]+-matengbeh-innovation\.vercel\.app$/.test(origin);
}

function response(body: unknown, status: number, origin: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Max-Age": "86400",
      ...(origin && allowed(origin) ? { "Access-Control-Allow-Origin": origin, "Vary": "Origin" } : {}),
    },
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin") || "";
  if (origin && !allowed(origin)) return response({ error: "Origin not allowed" }, 403, "");
  if (req.method === "OPTIONS") return response({ ok: true }, 200, origin);
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405, origin);

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return response({ error: "Authentication required" }, 401, origin);

    const url = Deno.env.get("SUPABASE_URL");
    const founderEmail = (Deno.env.get("LUMO_FOUNDER_EMAIL") || "").trim().toLowerCase();
    const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
    const secretKey = secretKeys.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const publishableKeys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    const anonKey = publishableKeys.default || Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !founderEmail || !secretKey || !anonKey) {
      return response({ error: "Founder activation is not configured on the server." }, 500, origin);
    }

    const caller = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: callerData, error: callerError } = await caller.auth.getUser(token);
    const user = callerData.user;
    if (callerError || !user) return response({ error: "Invalid session" }, 401, origin);
    if ((user.email || "").trim().toLowerCase() !== founderEmail || !user.email_confirmed_at) {
      return response({ error: "Founder identity could not be verified." }, 403, origin);
    }

    const admin = createClient(url, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const previousMetadata = user.app_metadata || {};
    const nextMetadata = { ...previousMetadata, platform_role: "founder" };
    const { data: updated, error: updateError } = await admin.auth.admin.updateUserById(user.id, {
      app_metadata: nextMetadata,
    });
    if (updateError) throw updateError;

    const { error: auditError } = await admin.from("platform_audit_logs").insert({
      actor_user_id: user.id,
      action: "platform.founder_activated",
      entity_type: "auth_user",
      entity_id: user.id,
      metadata: { email: founderEmail, role: "founder" },
    });
    if (auditError) {
      const { error: rollbackError } = await admin.auth.admin.updateUserById(user.id, {
        app_metadata: previousMetadata,
      });
      if (rollbackError) {
        throw new Error("Audit logging and role rollback both failed. Manual security review is required.");
      }
      return response({ error: "Activation cancelled because the audit log could not be recorded." }, 500, origin);
    }

    return response({
      success: true,
      message: "Espace Fondateur activé. Actualisez votre session.",
      user: { id: updated.user.id, platform_role: updated.user.app_metadata?.platform_role },
    }, 200, origin);
  } catch (error) {
    return response({ error: error instanceof Error ? error.message : "Unexpected error" }, 500, origin);
  }
});
