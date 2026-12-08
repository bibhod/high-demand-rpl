// POST /api/skills-check: receives the finished Skills Check, books the appointment (if any),
// and emails everything, with the documents attached, to the business inbox via Resend.
//
// Netlify environment variables (Project configuration > Environment variables):
//   RESEND_API_KEY  required. From resend.com > API Keys.
//   EMAIL_FROM      optional. Default "High Demand RPL <bookings@highdemandrpl.com.au>" (domain must be verified in Resend).
//   NOTIFY_EMAIL    optional. Where submissions (bookings + documents) go. Default "highdemandrpl@outlook.com".
//   EMAIL_DRY_RUN   optional, for local testing only: "1" logs the email instead of sending it.
import {
  MAX_FILE_BYTES, MAX_FILES, MAX_PARTS, SLOT_MINUTES,
  bookingsStore, findSlot, isUploadId, json, slotKey, slotLabel, uploadsStore
} from "../lib/shared.mjs";

const NOTIFY = () => process.env.NOTIFY_EMAIL || "highdemandrpl@outlook.com";
const FROM = () => process.env.EMAIL_FROM || "High Demand RPL <bookings@highdemandrpl.com.au>";
const DRY_RUN = () => process.env.EMAIL_DRY_RUN === "1";
const MODES = ["Phone call", "In person at our Campbelltown office"];

const clean = (v, max = 200) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeName = (n, ext) => (clean(n, 120).replace(/[\\/:*?"<>|]+/g, "_") || "document") .replace(/\.(pdf|jpe?g)$/i, "") + "." + ext;

function isPdf(b) { return b.length > 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46; } // %PDF
function isJpg(b) { return b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff; }

async function loadFile(store, f) {
  if (!f || !isUploadId(f.id)) throw new Error("bad_file");
  const parts = Number(f.parts);
  if (!Number.isInteger(parts) || parts < 1 || parts > MAX_PARTS) throw new Error("bad_file");
  const chunks = [];
  for (let i = 0; i < parts; i++) {
    const buf = await store.get(f.id + "/" + i, { type: "arrayBuffer" });
    if (!buf) throw new Error("file_missing");
    chunks.push(new Uint8Array(buf));
  }
  const size = chunks.reduce((n, c) => n + c.length, 0);
  if (size > MAX_FILE_BYTES) throw new Error("file_too_large");
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) { bytes.set(c, at); at += c.length; }
  const ext = isPdf(bytes) ? "pdf" : isJpg(bytes) ? "jpg" : null;
  if (!ext) throw new Error("bad_type");
  return { id: f.id, parts, filename: safeName(f.name, ext), size, content: Buffer.from(bytes).toString("base64") };
}

function icsFor(slot, mode, d) {
  const stamp = (t) => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end = slot.start.getTime() + SLOT_MINUTES * 60000;
  const where = mode === MODES[1] ? "25 Dumaresq Street, Campbelltown NSW 2560" : "Phone call: we will call " + d.phone;
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//High Demand RPL//Skills Check//EN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "UID:" + slotKey(slot.date, slot.time) + "-" + crypto.randomUUID() + "@highdemandrpl",
    "DTSTAMP:" + stamp(Date.now()), "DTSTART:" + stamp(slot.start), "DTEND:" + stamp(end),
    "SUMMARY:Free RPL Skills Check chat (High Demand RPL)",
    "LOCATION:" + where.replace(/[,;]/g, (c) => "\\" + c),
    "DESCRIPTION:30-minute chat about your Skills Check. Need to change it? Call 0431 577 425.",
    "END:VEVENT", "END:VCALENDAR"
  ].join("\r\n");
}

async function sendEmail(msg) {
  if (DRY_RUN()) {
    console.log("[EMAIL_DRY_RUN]", JSON.stringify({ ...msg, attachments: (msg.attachments || []).map((a) => ({ filename: a.filename, bytes: Math.round(a.content.length * 0.75) })) }, null, 2));
    return true;
  }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(msg)
  });
  if (!r.ok) console.error("Resend error", r.status, await r.text().catch(() => ""));
  return r.ok;
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!process.env.RESEND_API_KEY && !DRY_RUN()) return json({ error: "not_configured" }, 503);

  let b;
  try { b = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
  if (b.botField) return json({ ok: true }); // spam bot: pretend it worked

  const d = {
    name: clean(b.name, 120), phone: clean(b.phone, 40), email: clean(b.email, 160),
    industry: clean(b.industry, 120), qualification: clean(b.qualification, 200) || "Not sure",
    experience: clean(b.experience, 60), documents: clean(b.documents, 400) || "None ticked",
    start: clean(b.start, 60), page: clean(b.page, 300)
  };
  if (d.name.length < 2 || d.phone.replace(/[^\d]/g, "").length < 8 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email) || b.consent !== true) {
    return json({ error: "invalid" }, 400);
  }

  // Documents
  const fileRefs = Array.isArray(b.files) ? b.files : [];
  if (fileRefs.length > MAX_FILES) return json({ error: "too_many_files" }, 400);
  const uploads = uploadsStore();
  let files;
  try { files = await Promise.all(fileRefs.map((f) => loadFile(uploads, f))); }
  catch (e) { return json({ error: e.message || "bad_file" }, 400); }

  // Appointment: claim the slot first so two people can't book the same time
  let slot = null, mode = null;
  const bookings = bookingsStore();
  if (b.booking) {
    slot = findSlot(b.booking);
    mode = MODES.includes(b.bookingMode) ? b.bookingMode : MODES[0];
    if (!slot) return json({ error: "slot_unavailable" }, 409);
    const res = await bookings.set(slotKey(slot.date, slot.time), JSON.stringify({ name: d.name, phone: d.phone, email: d.email, mode, at: new Date().toISOString() }), { onlyIfNew: true });
    if (!res.modified) return json({ error: "slot_taken" }, 409);
  }

  const when = slot ? slotLabel(slot) : null;
  const rows = [
    ["Name", d.name], ["Phone", d.phone], ["Email", d.email],
    ["Appointment", when ? when + " (" + mode + ")" : "No appointment booked: please contact them"],
    ["Industry", d.industry], ["Qualification", d.qualification], ["Experience", d.experience],
    ["Documents they can provide", d.documents],
    ["Files attached", files.length ? files.map((f) => f.filename + " (" + (f.size < 1048576 ? Math.max(1, Math.round(f.size / 1024)) + " KB" : (f.size / 1048576).toFixed(1) + " MB") + ")").join(", ") : "None"],
    ["Wants to start", d.start], ["Consent", "Yes"], ["Sent from", d.page]
  ];
  const html = '<h2 style="font-family:Arial,sans-serif;color:#0B2545">New Free Skills Check' + (when ? " + appointment" : "") + "</h2>" +
    '<table cellpadding="8" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">' +
    rows.map(([k, v]) => '<tr><th align="left" style="background:#F4F6F8;border:1px solid #E1E6ED">' + esc(k) + '</th><td style="border:1px solid #E1E6ED">' + esc(v) + "</td></tr>").join("") +
    "</table>";
  const text = rows.map(([k, v]) => k + ": " + v).join("\n");

  const attachments = files.map((f) => ({ filename: f.filename, content: f.content }));
  if (slot) attachments.push({ filename: "appointment.ics", content: Buffer.from(icsFor(slot, mode, d)).toString("base64") });

  const ok = await sendEmail({
    from: FROM(), to: [NOTIFY()], reply_to: d.email,
    subject: (when ? "Appointment booked: " : "New Free Skills Check: ") + d.name + " (" + d.industry + ")" + (when ? " " + slot.date + " " + slot.time : ""),
    html, text, attachments
  });
  if (!ok) {
    if (slot) await bookings.delete(slotKey(slot.date, slot.time)); // free the time again
    return json({ error: "email_failed" }, 502);
  }

  // Sent: remove the uploaded files from storage (they now live only in the inbox)
  await Promise.all(files.flatMap((f) => Array.from({ length: f.parts }, (_, i) => uploads.delete(f.id + "/" + i)))).catch(() => {});

  // Confirmation to the candidate (only when they booked); a failure here doesn't undo the booking
  if (slot) {
    await sendEmail({
      from: FROM(), to: [d.email], reply_to: NOTIFY(),
      subject: "Your free RPL chat is booked: " + when,
      text: "Hi " + d.name + ",\n\nThanks for your Skills Check. Your free 30-minute chat is booked:\n\n" + when + "\n" +
        (mode === MODES[1] ? "In person at 25 Dumaresq Street, Campbelltown NSW 2560\n" : "We'll call you on " + d.phone + "\n") +
        "\nNeed to change the time? Reply to this email or call 0431 577 425.\n\nHigh Demand RPL",
      attachments: [{ filename: "appointment.ics", content: Buffer.from(icsFor(slot, mode, d)).toString("base64") }]
    }).catch(() => {});
  }

  return json({ ok: true, appointment: when, mode, files: files.length });
};

export const config = { path: "/api/skills-check" };
