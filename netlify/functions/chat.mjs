// POST /api/chat: the "Chat with us" assistant.
// Calls Claude through the Netlify AI Gateway (Netlify injects ANTHROPIC_API_KEY and
// ANTHROPIC_BASE_URL at runtime, so there is no key to manage) and streams the reply
// back as plain text. Usage is billed as Netlify credits.
//
// Optional environment variables (Netlify > Project configuration > Environment variables):
//   CHAT_MODEL        Claude model id (default claude-opus-5-5)
//   CHAT_DAILY_LIMIT  most messages per visitor per day (default 40)
//   CHAT_SITE_LIMIT   most messages for the whole site per day (default 1500)
//   CHAT_DISABLED=1   turn the chat off without a redeploy of code
import Anthropic from "@anthropic-ai/sdk";
import { getStore } from "@netlify/blobs";
import { SYSTEM_PROMPT } from "../lib/chat-knowledge.mjs";

const MODEL = process.env.CHAT_MODEL || "claude-opus-5-5";
const PER_VISITOR = Number(process.env.CHAT_DAILY_LIMIT) || 40;
const PER_SITE = Number(process.env.CHAT_SITE_LIMIT) || 1500;
const MAX_TURNS = 20;          // messages kept from the conversation
const MAX_CHARS = 1500;        // longest single visitor message
const MAX_TOTAL = 24000;       // whole conversation sent to the model

// The browser splits on this marker to tell a problem from the reply text.
const ERR = "\u0000ERR:";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

function cleanMessages(raw) {
  if (!Array.isArray(raw)) return null;
  const msgs = raw.slice(-MAX_TURNS).map((m) => ({
    role: m && m.role === "assistant" ? "assistant" : "user",
    content: typeof (m && m.content) === "string" ? m.content.trim() : ""
  })).filter((m) => m.content);
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return null;
  for (let i = 1; i < msgs.length; i++) if (msgs[i].role === msgs[i - 1].role) return null;
  if (msgs.some((m) => m.role === "user" && m.content.length > MAX_CHARS)) return null;
  let total = msgs.reduce((n, m) => n + m.content.length, 0);
  while (total > MAX_TOTAL && msgs.length > 2) { total -= msgs[0].content.length + msgs[1].content.length; msgs.splice(0, 2); }
  return msgs;
}

// Simple daily counters in Netlify Blobs: keeps one visitor (or a bot) from running up the bill.
async function overLimit(ip) {
  const store = getStore({ name: "chat-usage", consistency: "strong" });
  const day = new Date().toISOString().slice(0, 10);
  const keys = [`${day}/site`, `${day}/ip/${ip || "unknown"}`];
  const [site, mine] = await Promise.all(keys.map(async (k) => Number(await store.get(k)) || 0));
  if (site >= PER_SITE || mine >= PER_VISITOR) return true;
  await Promise.all([store.set(keys[0], String(site + 1)), store.set(keys[1], String(mine + 1))]);
  return false;
}

export default async (req, context) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (process.env.CHAT_DISABLED === "1" || !process.env.ANTHROPIC_API_KEY) return json({ error: "not_configured" }, 503);

  let body;
  try { body = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
  const messages = cleanMessages(body && body.messages);
  if (!messages) return json({ error: "bad_request" }, 400);

  try {
    if (await overLimit(context.ip)) return json({ error: "limit" }, 429);
  } catch (e) {
    console.error("chat usage counter failed", e);
  }

  const client = new Anthropic(); // credentials come from the Netlify AI Gateway
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (t) => controller.enqueue(enc.encode(t));
      try {
        const reply = client.messages.stream({
          model: MODEL,
          max_tokens: 2000,
          output_config: { effort: "low" },
          system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
          messages
        });
        for await (const event of reply) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") send(event.delta.text);
        }
        const final = await reply.finalMessage();
        if (final.stop_reason === "refusal") send(ERR + "refusal");
        else if (final.stop_reason === "max_tokens") send("…");
      } catch (e) {
        let code = "error";
        if (e instanceof Anthropic.RateLimitError) code = "busy";
        else if (e instanceof Anthropic.APIError) code = e.status >= 500 ? "busy" : "error";
        console.error("chat failed", e && e.status, e && e.message);
        send(ERR + code);
      }
      controller.close();
    }
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
  });
};

export const config = {
  path: "/api/chat",
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] }
};
