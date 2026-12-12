import { telegramTextParts } from "./tracking-telegram.ts";

type DB = {
  rpc(name: string, args: Record<string, unknown>): PromiseLike<{
    data: any;
    error: { code?: string; message?: string } | null;
  }>;
};
type Transport = (method: string, payload: unknown) => Promise<any>;

export async function handlePilotUpdate(
  db: DB, update: Record<string, any>, telegram: Transport, founder?: string,
): Promise<boolean> {
  const callback = update.callback_query;
  const message = callback ? callback.message : update.message;
  const sender = callback ? callback.from : message?.from;
  const reference = typeof callback?.data === "string" ? callback.data : "";
  const command = typeof message?.text === "string" ? message.text.trim() : "";
  const requests = /^\/os(?:@[\w]+)?\s+totehmize$/i.test(command);
  if (callback ? !reference.startsWith("os:") : !requests && !/^\/os(?:@[\w]+)?$/i.test(command)) return false;

  if (!founder || !/^[0-9a-f-]{36}$/i.test(founder) || !message || message.forward_origin ||
    message.is_automatic_forward || message.chat?.type !== "private" || !Number.isSafeInteger(sender?.id) ||
    sender.id <= 0 || sender.id !== message.chat.id || sender.is_bot ||
    !Number.isSafeInteger(message.message_id) || message.message_id <= 0) return true;

  const context = { founder, chat: String(sender.id), message: message.message_id };
  const rpc = (action: string, extra: Record<string, unknown> = {}) =>
    db.rpc("os_pilot", { p_action: action, p: { ...extra, ...context } });

  if (callback) {
    if (!/^os:[0-9a-f]{36}$/.test(reference) || typeof callback.id !== "string" ||
      !message.date || message.from?.is_bot !== true) return true;
    const { data, error } = await rpc("decide", { reference: reference.slice(3) });
    if (error?.message === "not_authorized") return true;
    // The durable receipt is replayable on the same still-authorized message.
    try {
      await telegram("answerCallbackQuery", {
        callback_query_id: callback.id,
        text: error ? "Décision indisponible. Rouvrez /os." : ({
          approved: "Approuvé pour contrôle interne.",
          verified: "Validation finale enregistrée.",
          changes_requested: "Retouche demandée.",
          rejected: "Refus enregistré.",
        } as Record<string, string>)[data.status],
        show_alert: true,
      });
    } catch { return true; }
    if (!error) {
      await telegram("editMessageReplyMarkup", {
        chat_id: context.chat, message_id: context.message, reply_markup: { inline_keyboard: [] },
      });
    }
    return true;
  }

  if (requests) {
    const { data, error } = await db.rpc("os_pilot_actor", { p_founder: founder, p_chat: context.chat });
    if (!error && data === true) {
      await telegram("sendMessage", {
        chat_id: context.chat,
        text: "Demandes de Totehmisation",
        protect_content: true,
        reply_markup: { inline_keyboard: [[{
          text: "Ouvrir les demandes", url: "https://www.higher.boutique/conquer#request-queue",
        }]] },
      });
    }
    return true;
  }

  const { data, error } = await rpc("desk");
  if (error) return true;
  const send = (text: string) => telegram("sendMessage", {
    chat_id: context.chat, text, protect_content: true, link_preview_options: { is_disabled: true },
  });
  if (!data) {
    await send("Aucun dossier GEK-003 à examiner.");
    return true;
  }
  const payload = data.payload;
  const items = (payload.items ?? []).map((item: Record<string, string>) => [
    item.name, item.email, "Objet — " + item.subject, item.text,
    "Coordonnées — " + item.source_url, "Qualification — " + item.evidence_url,
    item.evidence, "Vérifié le " + item.source_checked_at, "Conformité — " + item.legal_basis,
  ].join("\n"));
  const text = [
    "Creator Economy · Contrôle interne · Zéro envoi",
    `Version ${data.version} · ${data.status}`,
    data.hash, "",
    payload.title, "WHY — " + payload.why, "HOW — " + payload.how, "WHAT — " + payload.what,
    "", "Mandat Direction — " + payload.mission.brief, "Source Git — " + payload.mission.source_sha,
    "Portée et interdictions — " + payload.scope + " · " + payload.prohibitions.join(" · "),
    ...items.flatMap((item: string) => ["", item]),
    ...(payload.report ? ["", "Rapport Codex · " + payload.report.verdict, payload.report.summary,
      "Dossier approuvé · v" + payload.approved_version + " · " + payload.approved_hash,
      "Preuves du contrôle", JSON.stringify({
        checks: payload.report.checks, modèle: payload.report.model, exécution: payload.report.run_id,
        session: payload.report.thread_id, usage: payload.report.usage, registre: payload.registry_verification,
      })] : []),
    ...(payload.revision_notes ? ["", "Retouche — " + payload.revision_notes] : []),
  ].join("\n");
  let lastMessage;
  for (const part of telegramTextParts(text)) lastMessage = await send(part);
  if (data.status !== "ready_for_review") return true;
  const { data: buttons, error: buttonError } = await db.rpc("os_pilot", {
    p_action: "buttons",
    p: { ...context, message: lastMessage?.result?.message_id,
      id: data.id, hash: data.hash, version: data.version },
  });
  if (buttonError) return true;
  const labels = [
    [data.phase === "result" ? "Valider le résultat" : "Approuver", "approved"],
    ["Retoucher", "changes_requested"],
    ["Refuser", "rejected"],
  ];
  await telegram("editMessageReplyMarkup", {
    chat_id: context.chat, message_id: lastMessage.result.message_id,
    reply_markup: { inline_keyboard: [labels.map(([text, action]) => ({
      text, callback_data: "os:" + buttons[action],
    }))] },
  });
  return true;
}
