// GET /api/slots: the free 30-minute appointment times, grouped by day (Sydney time).
import { allSlots, bookingsStore, json, slotKey, SLOT_MINUTES, TIME_ZONE } from "../lib/shared.mjs";

export default async (req) => {
  if (req.method !== "GET") return json({ error: "method_not_allowed" }, 405);
  const { blobs } = await bookingsStore().list();
  const taken = new Set(blobs.map((b) => b.key));
  const dayLabel = new Intl.DateTimeFormat("en-AU", { timeZone: TIME_ZONE, weekday: "short", day: "numeric", month: "short" });
  const days = [];
  for (const s of allSlots()) {
    if (taken.has(slotKey(s.date, s.time))) continue;
    let day = days[days.length - 1];
    if (!day || day.date !== s.date) {
      day = { date: s.date, label: dayLabel.format(s.start), slots: [] };
      days.push(day);
    }
    const [h, m] = s.time.split(":").map(Number);
    day.slots.push({ key: slotKey(s.date, s.time), label: ((h + 11) % 12 + 1) + ":" + String(m).padStart(2, "0") + (h < 12 ? " am" : " pm") });
  }
  return json({ timeZone: TIME_ZONE, minutes: SLOT_MINUTES, days });
};

export const config = { path: "/api/slots" };
