// POST /api/upload?part=0&parts=3[&id=...]: stores one piece of a candidate's document.
// Files are sent in pieces of up to 2 MB so each request stays under Netlify's function size limit.
// The finished file is checked (PDF/JPG, 5 MB max) when the Skills Check is sent.
import { CHUNK_BYTES, MAX_PARTS, isUploadId, json, uploadsStore } from "../lib/shared.mjs";

const TYPES = { "application/pdf": "pdf", "image/jpeg": "jpg" };

export default async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const url = new URL(req.url);
  const part = Number(url.searchParams.get("part"));
  const parts = Number(url.searchParams.get("parts"));
  let id = url.searchParams.get("id");
  const type = (req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();

  if (!Number.isInteger(parts) || parts < 1 || parts > MAX_PARTS) return json({ error: "too_large" }, 413);
  if (!Number.isInteger(part) || part < 0 || part >= parts) return json({ error: "bad_part" }, 400);
  if (!TYPES[type]) return json({ error: "bad_type" }, 415);
  if (part === 0) id = crypto.randomUUID();
  else if (!isUploadId(id)) return json({ error: "bad_id" }, 400);

  const body = await req.arrayBuffer();
  if (body.byteLength === 0 || body.byteLength > CHUNK_BYTES) return json({ error: "bad_size" }, 413);

  await uploadsStore().set(id + "/" + part, body, { metadata: { type, parts, created: Date.now() } });
  return json({ id });
};

export const config = { path: "/api/upload" };
