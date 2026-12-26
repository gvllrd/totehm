// The two doors of the gallery process: the page a gallery opens from its letter, and the mail run that an event starts.
// Everything that decides lives in the database (20261226210000_gallery_offers.sql); this file carries it.

export interface Letter { id: string; kind: string; to: string | string[] | null; subject: string; body: string; stop?: string | null }
/** `halt` stops the run: the provider refuses the account or does not answer, so the next letters would meet the same wall. */
export interface Receipt { result: "sent" | "refused" | "later" | "unknown"; provider?: string; error?: string; halt?: boolean }
interface Run { mode: string; planned: number; letters: Letter[] }
export interface GalleryDeps {
  headers(req: Request): Record<string, string>;
  service(req: Request): Promise<boolean>;
  approved(): boolean;
  rpc(name: string, args: Record<string, unknown>): Promise<any>;
  photo(path: string): Promise<Blob>;
  mail(letter: Letter): Promise<Receipt>;
  wait(ms: number): Promise<unknown>;
}

const FROM = "TOTEHM <atelier@higher.boutique>";
const REPLY = "atelier@higher.boutique";
const DESK = "https://www.totehm.space/galleries";
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Plain text, one key per letter: Resend answers a repeated key with the first receipt instead of a second email. */
export async function sendLetter(letter: Letter, key: string | undefined, fetcher: typeof fetch = fetch): Promise<Receipt> {
  if (!letter.to?.length) return { result: "refused", error: "no_address" };
  if (!key) return { result: "later", error: "no_key", halt: true };
  let response: Response;
  try {
    response = await fetcher("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `gallery-${letter.id}` },
      body: JSON.stringify({ from: FROM, to: [letter.to].flat(), reply_to: REPLY, subject: letter.subject, text: letter.body,
        ...(letter.stop ? { headers: { "List-Unsubscribe": `<${letter.stop}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } } : {}) }),
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    return { result: "unknown", error: String(error).slice(0, 200), halt: true };
  }
  const text = await response.text().catch(() => "");
  if (response.ok) {
    try { return { result: "sent", provider: String(JSON.parse(text).id ?? "") }; } catch { return { result: "sent" }; }
  }
  const error = `${response.status} ${text}`.slice(0, 300);
  if ((response.status === 400 || response.status === 422) && /`to`|recipient/i.test(text)) return { result: "refused", error };
  if (response.status === 409 || response.status >= 500) return { result: "unknown", error, halt: response.status >= 500 };
  return { result: "later", error, halt: true };
}

const some = (n: number, one: string, many: string) => n ? [`${n} ${n === 1 ? one : many}`] : [];

/** One run, started by an event or by the day: what is due leaves, then the founder hears what waits. The next run may be
 *  tomorrow's, so this one takes batch after batch, and asks once more when the provider's answer got lost. */
const BATCH = 8;
async function deliver(deps: GalleryDeps) {
  const count = { planned: 0, sent: 0, waiting: 0, failed: 0 };
  if (!deps.approved()) return { ok: true, mode: "locked", ...count };
  const send = async (letter: Letter) => {
    const receipt = await deps.mail(letter);
    if (receipt.result !== "unknown") return receipt;
    await deps.wait(3000);
    return await deps.mail(letter);
  };
  let halted = "", run: Run, batches = 0;
  do {
    run = await deps.rpc("gallery_tick", { p_limit: BATCH });
    count.planned += run.planned;
    for (const letter of run.letters) {
      if (!halted && count.sent + count.waiting + count.failed) await deps.wait(600);
      const receipt: Receipt = halted ? { result: "later", error: halted } : await send(letter);
      if (receipt.halt) halted = receipt.error || "halted";
      const noted = await deps.rpc("gallery_sent",
        { p_letter: letter.id, p_result: receipt.result, p_provider: receipt.provider ?? null, p_error: receipt.error ?? null });
      count[noted?.status === "sent" ? "sent" : noted?.status === "failed" ? "failed" : "waiting"]++;
    }
  } while (run.letters.length === BATCH && !halted && ++batches < 4);
  const news: { letters: number; answers: number; failed: number; to: string[] } | null =
    halted || run.mode === "off" ? null : await deps.rpc("gallery_news", {});
  if (news?.to?.length) {
    const lines = [...some(news.letters, "letter waits for your approval.", "letters wait for your approval."),
      ...some(news.answers, "answer waits before the member reads it.", "answers wait before the members read them."),
      ...some(news.failed, "letter could not leave.", "letters could not leave.")];
    await send({ id: `desk-${crypto.randomUUID()}`, kind: "desk", to: news.to, subject: "Galleries: " + lines[0], body: lines.join("\n") + "\n\n" + DESK });
  }
  return { ok: true, mode: run.mode, ...count };
}

export function galleryHandler(deps: GalleryDeps) {
  return async (req: Request): Promise<Response> => {
    const headers = { ...deps.headers(req), "Cache-Control": "no-store" };
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
    if (req.method === "OPTIONS") return new Response("ok", { headers });
    if (req.method !== "POST") return json({ error: "method" }, 405);
    let body: Record<string, any>;
    try {
      const raw = await req.text();
      if (raw.length > 8000) return json({ error: "too_long" }, 413);
      body = Object(JSON.parse(raw));
    } catch { return json({ error: "bad_request" }, 400); }
    try {
      if (body.action === "deliver") {
        const once = req.headers.get("x-tick-token");
        const known = once ? await deps.rpc("edge_token_consume", { p_token: once, p_purpose: "gallery" }) : await deps.service(req);
        return known === true ? json(await deliver(deps)) : json({ error: "forbidden" }, 403);
      }
      const p_token = String(body.token ?? "");
      if (!UUID.test(p_token)) return json({ error: "not_found" });
      if (body.action === "open") return json(await deps.rpc("gallery_read", { p_token }));
      if (body.action === "answer") return json(await deps.rpc("gallery_answer", { p_token, p_answer: body.answer ?? {} }));
      if (body.action === "photo") {
        const path = await deps.rpc("gallery_photo", { p_token, p_slot: String(body.slot ?? "") });
        if (!path) return json({ error: "not_found" }, 404);
        const picture = await deps.photo(path);
        const type = /^image\/(jpeg|png|webp)$/.test(picture.type) ? picture.type : "application/octet-stream";
        return new Response(picture, { headers: { ...headers, "Content-Type": type, "X-Content-Type-Options": "nosniff" } });
      }
      return json({ error: "bad_action" }, 400);
    } catch (error) {
      console.error("[gallery]", body.action, String(error).slice(0, 300));
      return json({ error: "unavailable" }, 500);
    }
  };
}
