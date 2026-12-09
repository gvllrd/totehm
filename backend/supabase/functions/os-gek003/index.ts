import { createClient } from "npm:@supabase/supabase-js@2.49.10";
import { equalSecret } from "../_shared/os-gek003-auth.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const permissions: Record<string, string> = {
  enqueue: "DIRECTION",
  prepare: "SALES",
  status: "MONITOR",
  claim: "RUNNER",
  start: "RUNNER",
  heartbeat: "RUNNER",
  finish: "RUNNER",
  fail: "RUNNER",
};

const reply = (data: unknown, status: number) => Response.json(data, {
  status,
  headers: { "cache-control": "no-store" },
});

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return reply({ error: "method" }, 405);
  const gate = Deno.env.get("OS_GEK003_GATEWAY_ENABLED");
  if (gate === "false") return reply({ error: "disabled" }, 503);
  const authorization = req.headers.get("authorization");
  if (!authorization || !/^Bearer [A-Za-z0-9._~-]{24,160}$/.test(authorization)) {
    return reply({ error: "unauthorized" }, 403);
  }
  let body: Record<string, unknown>;
  try {
    const reader = req.body?.getReader();
    if (!reader) throw new Error("body");
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let text = "", size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) {
        await reader.cancel();
        return reply({ error: "body_too_large" }, 413);
      }
      text += decoder.decode(value, { stream: true });
    }
    body = JSON.parse(text + decoder.decode());
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("body");
  } catch {
    return reply({ error: "invalid_json" }, 400);
  }
  const action = body.action;
  if (typeof action !== "string" || !Object.hasOwn(permissions, action)) {
    return reply({ error: "unknown_action" }, 404);
  }
  const role = permissions[action];
  const configured = Deno.env.get("OS_GEK003_" + role + "_TOKEN");
  if (gate !== "true" || !configured || !equalSecret(authorization, "Bearer " + configured)) {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(authorization.slice(7)));
    const tokenHash = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
    const { data: capability, error } = await db.from("os_pilot_capabilities")
      .select("capability").eq("capability", role).eq("token_hash", tokenHash)
      .gt("expires_at", new Date().toISOString()).maybeSingle();
    if (error) return reply({ error: "registry_unavailable" }, 503);
    if (!capability) return reply({ error: "unauthorized" }, 403);
  }
  if (action === "enqueue" && body.department !== "sales") return reply({ error: "not_implemented" }, 501);
  const { data, error } = await db.rpc("os_pilot", { p_action: action, p: body });
  if (error) {
    return reply({ error: error.code === "P0001" ? "state_or_payload" : "registry_unavailable" },
      error.code === "P0001" ? 409 : 503);
  }
  return reply({ data }, 200);
});
