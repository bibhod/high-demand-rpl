// Shared settings and helpers for the Skills Check functions.
import { getStore } from "@netlify/blobs";

// ---------- Appointment settings: change these to change the booking calendar ----------
export const TIME_ZONE = "Australia/Sydney";
export const SLOT_MINUTES = 30;          // every appointment is 30 minutes
export const DAYS_AHEAD = 21;            // how far ahead people can book
export const MIN_NOTICE_MINUTES = 120;   // earliest booking is 2 hours from now
// Opening hours by weekday (0 = Sunday ... 6 = Saturday), as [open, close] in 24h "HH:MM".
// Matches the opening hours on the site: Mon-Fri 9am-5pm, Sat 9am-1pm, Sun closed.
export const OPENING_HOURS = {
  1: ["09:00", "17:00"], 2: ["09:00", "17:00"], 3: ["09:00", "17:00"],
  4: ["09:00", "17:00"], 5: ["09:00", "17:00"], 6: ["09:00", "13:00"]
};

// ---------- Upload settings ----------
export const MAX_FILE_BYTES = 5 * 1024 * 1024;   // 5 MB per file
export const MAX_FILES = 5;
export const CHUNK_BYTES = 2_000_000;           // files arrive in pieces to stay under the function size limit
export const MAX_PARTS = Math.ceil(MAX_FILE_BYTES / CHUNK_BYTES);

export const bookingsStore = () => getStore({ name: "skills-bookings", consistency: "strong" });
export const uploadsStore = () => getStore({ name: "skills-uploads", consistency: "strong" });

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isUploadId = (id) => typeof id === "string" && UUID.test(id);

// ---------- Sydney time helpers ----------
const fmt = new Intl.DateTimeFormat("en-AU", {
  timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23"
});
function zoned(date) {
  const p = Object.fromEntries(fmt.formatToParts(date).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, mi: +p.minute };
}
function offsetMinutes(date) {
  const z = zoned(date);
  return Math.round((Date.UTC(z.y, z.m - 1, z.d, z.h, z.mi) - Math.floor(date.getTime() / 60000) * 60000) / 60000);
}
/** "2026-12-10", "09:30" in Sydney -> Date (UTC instant) */
export function sydneyToDate(ymd, hm) {
  const [y, m, d] = ymd.split("-").map(Number);
  const [h, mi] = hm.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  let t = guess - offsetMinutes(new Date(guess)) * 60000;
  const off2 = offsetMinutes(new Date(t));
  if (guess - off2 * 60000 !== t) t = guess - off2 * 60000;
  return new Date(t);
}
const pad = (n) => String(n).padStart(2, "0");
const toMin = (hm) => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };
const toHm = (min) => pad(Math.floor(min / 60)) + ":" + pad(min % 60);

/** Every bookable slot in the window, as { date, time, start: Date } (ignores existing bookings). */
export function allSlots(now = new Date()) {
  const earliest = now.getTime() + MIN_NOTICE_MINUTES * 60000;
  const today = zoned(now);
  const out = [];
  for (let i = 0; i <= DAYS_AHEAD; i++) {
    const day = new Date(Date.UTC(today.y, today.m - 1, today.d + i));
    const ymd = day.getUTCFullYear() + "-" + pad(day.getUTCMonth() + 1) + "-" + pad(day.getUTCDate());
    const hours = OPENING_HOURS[day.getUTCDay()];
    if (!hours) continue;
    for (let t = toMin(hours[0]); t + SLOT_MINUTES <= toMin(hours[1]); t += SLOT_MINUTES) {
      const start = sydneyToDate(ymd, toHm(t));
      if (start.getTime() >= earliest) out.push({ date: ymd, time: toHm(t), start });
    }
  }
  return out;
}
export const slotKey = (date, time) => date + "T" + time;
const SLOT_RE = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/;
/** Returns the slot if the key is a real, bookable, future slot; otherwise null. */
export function findSlot(key, now = new Date()) {
  const m = SLOT_RE.exec(key || "");
  if (!m) return null;
  return allSlots(now).find((s) => s.date === m[1] && s.time === m[2]) || null;
}

/** Human label in Sydney time, e.g. "Thursday 10 December 2026, 9:30 am to 10:00 am (Sydney time)" */
export function slotLabel(slot) {
  const end = new Date(slot.start.getTime() + SLOT_MINUTES * 60000);
  const day = new Intl.DateTimeFormat("en-AU", { timeZone: TIME_ZONE, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(slot.start);
  const t = (d) => new Intl.DateTimeFormat("en-AU", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit", hour12: true }).format(d);
  return day + ", " + t(slot.start) + " to " + t(end) + " (Sydney time)";
}
