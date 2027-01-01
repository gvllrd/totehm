// The two doors of a call for offers: the page a gallery or a tattoo studio opens from its letter, and the run that an event starts.
// Everything that decides lives in the database (20261231140000_gallery_offers.sql); this file carries it.
/** A city to read, and the key that opens it to its reader. */
export interface Town { id: string; key: string; segment: string; city: string; country: string | null }
/** One house of the open directory. Without an email, it waits for the founder to complete it. */
export interface Place { ref: string; name: string; email: string | null; site: string | null }
export interface Letter { id: string; kind: string; to: string | string[] | null; subject: string; body: string; stop?: string | null }
/** `halt` stops the run: the provider refuses the account or does not answer, so the next letters would meet the same wall. */
export interface Receipt { result: "sent" | "refused" | "later" | "unknown"; provider?: string; error?: string; halt?: boolean }
interface Run { mode: string; planned: number; letters: Letter[]; city: Town | null }
export interface GalleryDeps {
  headers(req: Request): Record<string, string>;
  service(req: Request): Promise<boolean>;
  approved(): boolean;
  rpc(name: string, args: Record<string, unknown>): Promise<any>;
  photo(path: string): Promise<Blob>;
  keep(path: string, picture: Blob): Promise<void>;
  city(town: Town): Promise<Place[]>;
  /** The answer leaves now, the work goes on behind it. */
  later(work: Promise<unknown>): void;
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

/** The houses of a city. totehm.space reads them (space/api/houses.mjs): this function may compute for two seconds, a large city takes five. */
export async function readCity(town: Town, fetcher: typeof fetch = fetch): Promise<Place[]> {
  const response = await fetcher("https://www.totehm.space/api/houses", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: town.key }), signal: AbortSignal.timeout(45_000),
  });
  const said = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(said?.places)) throw new Error(said?.error ?? "totehm.space " + response.status);
  return said.places;
}

const some = (n: number, one: string, many: string) => n ? [`${n} ${n === 1 ? one : many}`] : [];

/** One run, started by an event or by the day: a city is read when a request needs it, what is due leaves, then the founder
 *  hears what waits. The next run may be tomorrow's, so this one goes on while it has time (a function lives 150 seconds),
 *  and asks once more when the provider's answer got lost. It never wakes itself. */
const BATCH = 8, TIME = 95_000;
async function deliver(deps: GalleryDeps) {
  const count = { planned: 0, sent: 0, waiting: 0, failed: 0 }, start = Date.now();
  if (!deps.approved()) return { ok: true, mode: "locked", ...count };
  const twice = async <T>(work: () => Promise<T>, lost: (said: T) => boolean, pause: number): Promise<T> => {
    const said = await work();
    if (!lost(said)) return said;
    await deps.wait(pause);
    return await work();
  };
  const send = (letter: Letter) => twice(() => deps.mail(letter), (receipt) => receipt.result === "unknown", 3000);
  const read = (town: Town) => twice(() => deps.city(town).then((places) => ({ places, error: null as string | null }),
    (error) => ({ places: null, error: String(error?.message ?? error).slice(0, 300) })), (said) => !!said.error && Date.now() - start < 40_000, 10000);
  let halted = "", run: Run;
  do {
    run = await deps.rpc("gallery_tick", { p_limit: BATCH });
    count.planned += run.planned;
    if (run.city) {
      const { places, error } = await read(run.city);
      await deps.rpc("gallery_found", { p_id: run.city.id, p_places: places, p_error: error });
    }
    for (const letter of run.letters) {
      if (!halted && count.sent + count.waiting + count.failed) await deps.wait(600);
      const receipt: Receipt = halted ? { result: "later", error: halted } : await send(letter);
      if (receipt.halt) halted = receipt.error || "halted";
      const noted = await deps.rpc("gallery_sent",
        { p_letter: letter.id, p_result: receipt.result, p_provider: receipt.provider ?? null, p_error: receipt.error ?? null });
      count[noted?.status === "sent" ? "sent" : noted?.status === "failed" ? "failed" : "waiting"]++;
    }
  } while (!halted && (run.city || run.letters.length === BATCH) && Date.now() - start < TIME);
  const news: { calls: number; letters: number; answers: number; failed: number; to: string[] } | null =
    halted || run.mode === "off" ? null : await deps.rpc("gallery_news", {});
  if (news?.to?.length) {
    const lines = [...some(news.calls, "call waits for your approval.", "calls wait for your approval."),
      ...some(news.letters, "letter waits for your approval.", "letters wait for your approval."),
      ...some(news.answers, "answer waits before the member reads it.", "answers wait before the members read them."),
      ...some(news.failed, "letter could not leave.", "letters could not leave.")];
    await send({ id: `desk-${crypto.randomUUID()}`, kind: "desk", to: news.to, subject: "Calls for offers: " + lines[0], body: lines.join("\n") + "\n\n" + DESK });
  }
  return { ok: true, mode: run.mode, ...count };
}

/** A page of a gallery speaks JSON. Its answer comes as a form when a picture comes with it. */
const PICTURE = 4_000_000;
async function said(req: Request): Promise<Record<string, any> | "too_long"> {
  if (!req.headers.get("content-type")?.startsWith("multipart/form-data")) {
    const raw = await req.text();
    return raw.length > 8000 ? "too_long" : Object(JSON.parse(raw));
  }
  if (!(Number(req.headers.get("content-length") ?? 0) <= PICTURE + 20_000)) return "too_long";
  const form = await req.formData(), words = String(form.get("said") ?? ""), picture = form.get("picture");
  if (words.length > 8000 || picture instanceof Blob && picture.size > PICTURE) return "too_long";
  return { ...Object(JSON.parse(words)), picture: picture instanceof Blob ? picture : null };
}

export function galleryHandler(deps: GalleryDeps) {
  return async (req: Request): Promise<Response> => {
    const headers = { ...deps.headers(req), "Cache-Control": "no-store" };
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
    if (req.method === "OPTIONS") return new Response("ok", { headers });
    if (req.method !== "POST") return json({ error: "method" }, 405);
    let body: Record<string, any> | "too_long";
    try { body = await said(req); } catch { return json({ error: "bad_request" }, 400); }
    if (body === "too_long") return json({ error: "too_long" }, 413);
    try {
      if (body.action === "deliver") {
        const once = req.headers.get("x-tick-token");
        const known = once ? await deps.rpc("edge_token_consume", { p_token: once, p_purpose: "gallery" }) : await deps.service(req);
        if (known !== true) return json({ error: "forbidden" }, 403);
        if (!once) return json(await deliver(deps));   // the run of the day waits for its receipt
        deps.later(deliver(deps).catch((error) => console.error("[gallery] deliver", String(error).slice(0, 300))));
        return json({ ok: true, mode: "started" }, 202);
      }
      const p_token = String(body.token ?? "");
      if (!UUID.test(p_token)) return json({ error: "not_found" });
      if (body.action === "open") return json(await deps.rpc("gallery_read", { p_token }));
      if (body.action === "answer") {
        if (body.picture) {
          const head = new Uint8Array(await body.picture.slice(0, 3).arrayBuffer());
          if (String(head) !== "255,216,255") return json({ error: "photo" });
          const shelf = await deps.rpc("gallery_shelf", { p_token });
          if (shelf) await deps.keep(shelf, new Blob([body.picture], { type: "image/jpeg" }));
        }
        return json(await deps.rpc("gallery_answer", { p_token, p_answer: { ...Object(body.answer), ...(body.picture && { photo: true }) } }));
      }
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
