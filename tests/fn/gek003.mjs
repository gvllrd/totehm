import assert from "node:assert/strict";
import { equalSecret } from "../../backend/supabase/functions/_shared/os-gek003-auth.ts";
import { handlePilotUpdate } from "../../backend/supabase/functions/_shared/os-gek003-telegram.ts";
import { parseReport, runOnce } from "../../backend/n8n/workers/gek003/runner.mjs";

const founder = "11111111-1111-4111-8111-111111111111";
const ref = "1".repeat(36);
const user = { id: 123 };
const chat = { type: "private", id: 123 };
const callback = {
  id: "fixture-callback",
  from: user,
  data: "os:" + ref,
  message: { message_id: 7, chat, date: 1, from: { is_bot: true } },
};

Deno.test("secret comparison and reserved Telegram namespace", async () => {
  assert.equal(equalSecret("foo", "foo"), true);
  assert.equal(equalSecret("foo", "goo"), false);
  assert.equal(equalSecret("foo", undefined), false);
  const none = () => { throw new Error("unexpected I/O"); };
  const db = { rpc: none };
  assert.equal(await handlePilotUpdate(db, { message: { text: "/spot" } }, none, founder), false);
  assert.equal(await handlePilotUpdate(db, { callback_query: callback }, none, undefined), true);
  assert.equal(await handlePilotUpdate(db, { callback_query: {
    ...callback, message: { ...callback.message, forward_origin: {} },
  } }, none, founder), true);
  assert.equal(await handlePilotUpdate(db, { callback_query: {
    ...callback, from: { id: 124 },
  } }, none, founder), true);
  assert.equal(await handlePilotUpdate(db, { callback_query: {
    ...callback, message: { ...callback.message, chat: { ...chat, type: "group" } },
  } }, none, founder), true);
});

Deno.test("Private founder command links to the authenticated Totehmization queue", async () => {
  const update = { message: { text: "/os totehmize", from: user, chat, message_id: 8 } };
  const deliveries = [];
  const deliver = async (method, body) => deliveries.push({ method, body });
  const db = { async rpc(name, args) {
    assert.equal(name, "os_pilot_actor");
    assert.deepEqual(args, { p_founder: founder, p_chat: "123" });
    return { data: true, error: null };
  } };
  assert.equal(await handlePilotUpdate(db, update, deliver), true);
  assert.equal(await handlePilotUpdate({ async rpc() { return { data: false, error: null }; } }, update, deliver, founder), true);
  assert.equal(deliveries.length, 0);
  assert.equal(await handlePilotUpdate(db, update, deliver, founder), true);
  assert.equal(deliveries.length, 1);
  assert.equal(deliveries[0].method, "sendMessage");
  assert.equal(deliveries[0].body.protect_content, true);
  assert.equal(deliveries[0].body.reply_markup.inline_keyboard[0][0].url, "https://www.higher.boutique/conquer#request-queue");
});

Deno.test("Telegram acknowledges only after a durable decision and recovers after ack failure", async () => {
  const calls = [];
  let ok = false;
  const db = { async rpc(name, data) {
    calls.push(name);
    assert.deepEqual(data, { p_action: "decide", p: { founder, reference: ref, chat: "123", message: 7 } });
    return { data: { status: "verified" }, error: null };
  } };
  const tg = async (method) => {
    calls.push(method);
    if (!ok) throw new Error("mock delivery failure");
  };
  await handlePilotUpdate(db, { callback_query: callback }, tg, founder);
  assert.deepEqual(calls, ["os_pilot", "answerCallbackQuery"]);
  ok = true;
  await handlePilotUpdate(db, { callback_query: callback }, tg, founder);
  assert.deepEqual(calls.slice(2), ["os_pilot", "answerCallbackQuery", "editMessageReplyMarkup"]);
  const revoked = { async rpc() { return { data: null, error: { message: "not_authorized" } }; } };
  await handlePilotUpdate(revoked, { callback_query: callback }, () => assert.fail("unauthorized transport"), founder);
});

const output = [
  { type: "thread.started", thread_id: founder },
  { type: "item.completed", item: { type: "agent_message", text: JSON.stringify({
    verdict: "pass", summary: "Contrôle du résultat fictif uniquement.",
    checks: { complete: true, deduplicated: true, sources_consistent: true, scope_respected: true },
  }) } },
  { type: "turn.completed", usage: { input_tokens: 10, cached_input_tokens: 0, output_tokens: 8 } },
].map(event => JSON.stringify(event)).join("\n");

Deno.test("Codex structured output and idempotent finish", async () => {
  assert.equal(parseReport(output, "fixture").verdict, "pass");
  assert.throws(() => parseReport("not JSON", "fixture"), /invalid_output/);
  const calls = [];
  let executions = 0;
  let previous;
  const rpc = (action, data) => {
    calls.push(action);
    if (action === "claim") return { id: founder, lease: founder };
    if (action === "start") return { payload: { fixture: true } };
    if (action === "finish" && !previous) {
      previous = data;
      throw new Error("lost receipt");
    }
    assert.deepEqual(data, previous);
  };
  assert.equal(await runOnce(rpc, "fixture", async () => {
    executions++;
    return output;
  }), "verified");
  assert.equal(executions, 1);
  assert.deepEqual(calls, ["claim", "start", "finish", "finish"]);
});

Deno.test("Timeout and malformed Codex output keep the registry failed", async () => {
  for (const reason of ["timeout", "invalid_output"]) {
    const calls = [];
    const rpc = (action, data) => {
      calls.push(action);
      if (action === "claim") return { id: founder, lease: founder };
      if (action === "start") return { payload: {} };
      assert.equal(data.reason, reason);
    };
    assert.equal(await runOnce(rpc, "fixture", async () => {
      if (reason === "timeout") throw new Error(reason);
      return "{}";
    }), reason);
    assert.deepEqual(calls, ["claim", "start", "fail"]);
  }
});
