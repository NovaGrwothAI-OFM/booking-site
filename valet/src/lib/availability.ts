import "server-only";
import { DateTime } from "luxon";
import type { Prisma, PrismaClient, Settings } from "@prisma/client";
import { prisma } from "./db";
import { TZ } from "./config";

type Db = PrismaClient | Prisma.TransactionClient;
export type DayHours = { open: string; close: string } | null;
export type WorkingHours = Record<string, DayHours>; // "1" (Mon) .. "7" (Sun)

export const DEFAULT_HOURS: WorkingHours = {
  "1": { open: "08:00", close: "17:00" },
  "2": { open: "08:00", close: "17:00" },
  "3": { open: "08:00", close: "17:00" },
  "4": { open: "08:00", close: "17:00" },
  "5": { open: "08:00", close: "17:00" },
  "6": { open: "09:00", close: "14:00" },
  "7": null,
};

export async function getSettings(db: Db = prisma): Promise<Settings> {
  const s = await db.settings.findUnique({ where: { id: 1 } });
  if (s) return s;
  return db.settings.create({ data: { id: 1, workingHours: DEFAULT_HOURS, businessName: process.env.BUSINESS_NAME || "Your Detailing Co." } });
}

const hm = (s: string) => { const [h, m] = s.split(":").map(Number); return { hour: h, minute: m }; };

function dayWindow(day: DateTime, hours: WorkingHours) {
  const h = hours[String(day.weekday)];
  if (!h || !h.open || !h.close) return null;
  const open = day.startOf("day").set(hm(h.open));
  const close = day.startOf("day").set(hm(h.close));
  return close > open ? { open, close } : null;
}

/**
 * Work out when a job finishes, counting only working hours. A 2-day wrap that
 * starts Friday 8am carries over into the next working day, skipping closed days.
 */
export function computeEnd(start: DateTime, mins: number, hours: WorkingHours): DateTime | null {
  let cursor: DateTime = start.setZone(TZ);
  let remaining = mins;
  for (let i = 0; i < 120; i++) {
    const w = dayWindow(cursor, hours);
    if (w && cursor >= w.open && cursor < w.close) {
      const avail = w.close.diff(cursor, "minutes").minutes;
      if (remaining <= avail) return cursor.plus({ minutes: remaining });
      remaining -= avail;
    } else if (w && cursor < w.open) {
      cursor = w.open;
      continue;
    }
    // jump to the next day's opening time
    let next: DateTime = cursor.plus({ days: 1 }).startOf("day");
    for (let j = 0; j < 14; j++) {
      const nw = dayWindow(next, hours);
      if (nw) { next = nw.open; break; }
      next = next.plus({ days: 1 });
    }
    cursor = next;
  }
  return null;
}

type Interval = { start: number; end: number };

export async function getBusy(from: Date, to: Date, opts: { excludeId?: string; db?: Db; bufferMins?: number } = {}): Promise<Interval[]> {
  const db = opts.db ?? prisma;
  const buffer = (opts.bufferMins ?? 0) * 60_000;
  const [bookings, blocks] = await Promise.all([
    db.booking.findMany({
      where: { status: "CONFIRMED", start: { lt: to }, end: { gt: from }, ...(opts.excludeId ? { id: { not: opts.excludeId } } : {}) },
      select: { start: true, end: true },
    }),
    db.blockedTime.findMany({ where: { start: { lt: to }, end: { gt: from } }, select: { start: true, end: true } }),
  ]);
  return [
    ...bookings.map((b) => ({ start: b.start!.getTime() - buffer, end: b.end!.getTime() + buffer })),
    ...blocks.map((b) => ({ start: b.start.getTime(), end: b.end.getTime() })),
  ];
}

const overlaps = (s: number, e: number, busy: Interval[]) => busy.some((b) => s < b.end && e > b.start);

/** Bookable start times, grouped by UK date (yyyy-MM-dd), between two UK dates inclusive. */
export async function getAvailability(fromDate: string, toDate: string, mins: number, excludeId?: string) {
  const s = await getSettings();
  const hours = s.workingHours as WorkingHours;
  const now = DateTime.now().setZone(TZ);
  const earliest = now.plus({ hours: s.minNoticeHours });
  const latest = now.plus({ days: s.maxAdvanceDays }).endOf("day");
  let day = DateTime.fromISO(fromDate, { zone: TZ }).startOf("day");
  const last = DateTime.fromISO(toDate, { zone: TZ }).startOf("day");
  // busy window: include enough after the range for multi-day jobs
  const busy = await getBusy(day.toJSDate(), last.plus({ days: 30 }).toJSDate(), { excludeId, bufferMins: s.bufferMins });

  const result: Record<string, string[]> = {};
  for (; day <= last; day = day.plus({ days: 1 })) {
    const key = day.toISODate()!;
    result[key] = [];
    if (day > latest) continue;
    const w = dayWindow(day, hours);
    if (!w) continue;
    for (let t = w.open; t < w.close; t = t.plus({ minutes: s.slotIntervalMins })) {
      if (t < earliest) continue;
      const end = computeEnd(t, mins, hours);
      if (!end) continue;
      if (overlaps(t.toMillis(), end.toMillis(), busy)) continue;
      result[key].push(t.toISO()!);
    }
  }
  return result;
}

export class SlotError extends Error {}

/**
 * Re-check a slot inside a locked transaction so two people can never grab the same time.
 * strict = customer booking (must be an offered slot); admin can place a job at any time.
 */
export async function lockAndCheckSlot(tx: Prisma.TransactionClient, startIso: string, mins: number, opts: { strict: boolean; excludeId?: string }) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(424242)`;
  const s = await getSettings(tx);
  const hours = s.workingHours as WorkingHours;
  const start = DateTime.fromISO(startIso, { zone: TZ });
  if (!start.isValid) throw new SlotError("Invalid time");
  let end = computeEnd(start, mins, hours);
  if (opts.strict) {
    const w = dayWindow(start, hours);
    if (!w || start < w.open || start >= w.close || !end) throw new SlotError("That time is outside working hours.");
    if (start < DateTime.now().plus({ hours: s.minNoticeHours })) throw new SlotError("That time is too soon to book.");
    if (start > DateTime.now().plus({ days: s.maxAdvanceDays }).endOf("day")) throw new SlotError("That date is too far ahead.");
  }
  if (!end) end = start.plus({ minutes: mins });
  const busy = await getBusy(start.toJSDate(), end.toJSDate(), { excludeId: opts.excludeId, db: tx, bufferMins: s.bufferMins });
  if (overlaps(start.toMillis(), end.toMillis(), busy)) throw new SlotError("Sorry, that time has just been taken. Please pick another slot.");
  return { start: start.toJSDate(), end: end.toJSDate() };
}

/** For quote requests: preferred time only (not reserved), end estimated. */
export async function estimateEnd(startIso: string, mins: number) {
  const s = await getSettings();
  const start = DateTime.fromISO(startIso, { zone: TZ });
  const end = computeEnd(start, mins, s.workingHours as WorkingHours) ?? start.plus({ minutes: mins });
  return { start: start.toJSDate(), end: end.toJSDate() };
}
