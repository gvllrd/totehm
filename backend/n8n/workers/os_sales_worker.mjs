// TOTEHM OS — provider-neutral commercial research worker. No outbound emails.
export function validateResearch(result) {
  if (!result || typeof result !== "object" || Array.isArray(result)) throw new Error("invalid_result");
  for (const key of ["title", "why", "how", "what"]) {
    if (typeof result[key] !== "string" || result[key].trim().length < 15) throw new Error("missing_" + key);
  }
  if (!Array.isArray(result.items) || result.items.length < 1 || result.items.length > 10) throw new Error("invalid_items");
  for (const item of result.items) {
    for (const key of ["name", "email", "subject", "text", "source_url", "source_checked_at", "legal_basis"]) {
      if (typeof item?.[key] !== "string" || !item[key].trim()) throw new Error("missing_" + key);
    }
    if (!/^https:\/\//.test(item.source_url) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.email)) throw new Error("invalid_source_or_email");
    if (item.legal_basis === "unknown") throw new Error("unreviewed_prospect");
  }
  return result;
}

const required = (env, name) => {
  if (!env[name]) throw new Error("missing_configuration_" + name);
  return env[name];
};

export async function run({ env = process.env, fetchImpl = fetch, logger = console } = {}) {
  const base = required(env, "SUPABASE_URL");
  const key = required(env, "SUPABASE_SERVICE_ROLE_KEY");
  const agent = required(env, "OS_AGENT_ENDPOINT");
  const token = required(env, "OS_AGENT_TOKEN");
  const workerId = "sales-worker-" + (env.OS_WORKER_ID || "default");
  if (!/^https:\/\//.test(base) || !/^https:\/\//.test(agent)) throw new Error("https_required");

  const rpc = async (functionName, payload) => {
    const response = await fetchImpl(base.replace(/\/$/, "") + "/rest/v1/rpc/" + functionName, {
      method: "POST",
      headers: { apikey: key, authorization: "Bearer " + key, "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error("supabase_rpc_" + functionName + "_http_" + response.status);
    return response.json();
  };

  const job = await rpc("os_sales_claim", { p_worker: workerId });
  if (!job) {
    logger.log("No queued commercial job");
    return { processed: 0 };
  }

  try {
    const response = await fetchImpl(agent, {
      method: "POST",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({
        contract_version: "totehm-os-sales-v1",
        job,
        document_urls: [
          "https://raw.githubusercontent.com/gvllrd/totehm/main/TOTEHM_OS/AI_ONBOARDING.md",
          "https://raw.githubusercontent.com/gvllrd/totehm/main/TOTEHM_OS/departments/sales.md",
          "https://raw.githubusercontent.com/gvllrd/totehm/main/TOTEHM_OS/departments/marketing.md",
          "https://raw.githubusercontent.com/gvllrd/totehm/main/BRAND.md",
          "https://raw.githubusercontent.com/gvllrd/totehm/main/com/CLAUDE.md"
        ],
        constraints: { no_email_sending: true, max_prospects: 10, require_real_sources: true }
      }),
      signal: AbortSignal.timeout(240000)
    });
    if (!response.ok) throw new Error("ai_gateway_http_" + response.status);
    const output = validateResearch(await response.json());
    const dossierId = await rpc("os_sales_finish", {
      p_job: job.id, p_worker: workerId, p_result: output,
      p_provider: env.OS_PROVIDER_NAME || "external-ai"
    });
    logger.log("Dossier ready: " + dossierId);
    return { processed: 1, dossier_id: dossierId };
  } catch (error) {
    logger.error("Commercial job failed: " + String(error.message).slice(0, 200));
    // Leased jobs may be reclaimed after 10 minutes (at most three attempts).
    return { processed: 0, error: "research_failed_retry_after_lease" };
  }
}
if (process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href) {
  run().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
