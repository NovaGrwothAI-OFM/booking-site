"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { DateTime } from "luxon";
import { prisma } from "@/lib/db";
import { TZ } from "@/lib/config";
import { lockAndCheckSlot, SlotError, estimateEnd, WorkingHours } from "@/lib/availability";
import { sendStatusEmail } from "@/lib/emails";
import { requireAdmin } from "./session";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const pence = (v: string) => {
  if (!v) return null;
  const n = Number(v.replace(/[£,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
};
/** datetime-local value (UK wall clock) -> ISO */
const ukLocal = (v: string) => {
  const d = DateTime.fromISO(v, { zone: TZ });
  return d.isValid ? d.toISO()! : null;
};
const back = (path: string, msg: { error?: string; ok?: string }): never => {
  const q = new URLSearchParams(msg as Record<string, string>).toString();
  redirect(`${path}?${q}`);
};

// ---------------- bookings ----------------

export async function updateBooking(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const action = str(formData, "action");
  const path = `/admin/bookings/${id}`;
  const b = await prisma.booking.findUnique({ where: { id } });
  if (!b) back("/admin/bookings", { error: "Booking not found" });
  const booking = b!;
  const notify = formData.get("notify") === "on";
  const message = str(formData, "message");
  let okMsg = "Saved";

  try {
    if (action === "confirm" || action === "reschedule" || action === "quote") {
      const startIso = ukLocal(str(formData, "start"));
      if (!startIso) back(path, { error: "Please choose a date and time." });
      const mins = Math.max(15, Number(str(formData, "durationMins")) || booking.durationMins);
      const price = formData.has("price") ? pence(str(formData, "price")) : booking.pricePence;
      if (Number.isNaN(price)) back(path, { error: "Price doesn't look right." });

      if (action === "quote") {
        if (price == null) back(path, { error: "Enter a quote price." });
        const t = await estimateEnd(startIso!, mins);
        const u = await prisma.booking.update({ where: { id }, data: { status: "QUOTED", pricePence: price, quoteMessage: message, start: t.start, end: t.end, durationMins: mins } });
        const r = await sendStatusEmail(u, "quoted", message);
        okMsg = r.ok ? "Quote sent to the customer." : "Quote saved, but the email failed: " + r.error;
      } else {
        if (action === "confirm" && price == null) back(path, { error: "Enter the agreed price before confirming." });
        const u = await prisma.$transaction(async (tx) => {
          const t = await lockAndCheckSlot(tx, startIso!, mins, { strict: false, excludeId: id });
          return tx.booking.update({ where: { id }, data: { status: "CONFIRMED", start: t.start, end: t.end, durationMins: mins, pricePence: price } });
        });
        if (notify) await sendStatusEmail(u, action === "confirm" ? "confirmed" : "rescheduled", message);
        okMsg = action === "confirm" ? "Booking confirmed and added to your diary." : "Booking moved.";
      }
    } else if (action === "cancel" || action === "decline") {
      const u = await prisma.booking.update({ where: { id }, data: { status: action === "cancel" ? "CANCELLED" : "DECLINED" } });
      if (notify) await sendStatusEmail(u, action === "cancel" ? "cancelled" : "declined", message);
      okMsg = action === "cancel" ? "Booking cancelled. The time is free again." : "Enquiry declined.";
    } else if (action === "complete") {
      await prisma.booking.update({ where: { id }, data: { status: "COMPLETED" } });
      okMsg = "Marked as completed.";
    } else if (action === "notes") {
      await prisma.booking.update({ where: { id }, data: { adminNotes: str(formData, "adminNotes") } });
      okMsg = "Notes saved.";
    }
  } catch (e) {
    if (e instanceof SlotError) back(path, { error: "That clashes with another booking or blocked time. " + e.message.replace(/^Sorry, /, "") });
    throw e;
  }
  revalidatePath("/admin", "layout");
  back(path, { ok: okMsg });
}

// ---------------- services ----------------

export async function saveService(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const price = str(formData, "priceType") === "quote" ? null : pence(str(formData, "price"));
  if (Number.isNaN(price) || (str(formData, "priceType") !== "quote" && price == null)) back("/admin/services", { error: "Enter a price, or choose 'Request a quote'." });
  const hours = Number(str(formData, "durationHours")) || 0;
  const durationMins = Math.round(hours * 60);
  if (durationMins < 15) back("/admin/services", { error: "Duration must be at least 0.25 hours (15 min)." });
  const data = {
    name: str(formData, "name"),
    description: str(formData, "description"),
    pricePence: price,
    durationMins,
    isWrap: formData.get("isWrap") === "on",
    active: formData.get("active") === "on",
    sortOrder: Number(str(formData, "sortOrder")) || 0,
  };
  if (!data.name) back("/admin/services", { error: "Service needs a name." });
  if (id) await prisma.service.update({ where: { id }, data });
  else await prisma.service.create({ data });
  revalidatePath("/", "layout");
  back("/admin/services", { ok: `Saved “${data.name}”.` });
}

export async function deleteService(formData: FormData) {
  await requireAdmin();
  await prisma.service.delete({ where: { id: str(formData, "id") } });
  revalidatePath("/", "layout");
  back("/admin/services", { ok: "Service deleted. Past bookings keep their details." });
}

// ---------------- availability ----------------

export async function saveSettings(formData: FormData) {
  await requireAdmin();
  const hours: WorkingHours = {};
  for (let d = 1; d <= 7; d++) {
    const open = str(formData, `open_${d}`), close = str(formData, `close_${d}`);
    hours[d] = formData.get(`on_${d}`) === "on" && open && close && close > open ? { open, close } : null;
  }
  const n = (k: string, min: number, max: number, def: number) => Math.min(max, Math.max(min, Number(str(formData, k)) || def));
  await prisma.settings.upsert({
    where: { id: 1 },
    create: { id: 1, workingHours: hours },
    update: {
      workingHours: hours,
      slotIntervalMins: n("slotIntervalMins", 15, 240, 30),
      minNoticeHours: Math.max(0, Number(str(formData, "minNoticeHours")) || 0),
      maxAdvanceDays: n("maxAdvanceDays", 1, 365, 90),
      bufferMins: Math.max(0, Number(str(formData, "bufferMins")) || 0),
    },
  });
  back("/admin/availability", { ok: "Availability saved." });
}

export async function addBlock(formData: FormData) {
  await requireAdmin();
  const allDay = formData.get("allDay") === "on";
  const fromDate = str(formData, "fromDate"), toDate = str(formData, "toDate") || fromDate;
  let start: DateTime, end: DateTime;
  if (allDay) {
    start = DateTime.fromISO(fromDate, { zone: TZ }).startOf("day");
    end = DateTime.fromISO(toDate, { zone: TZ }).plus({ days: 1 }).startOf("day");
  } else {
    start = DateTime.fromISO(`${fromDate}T${str(formData, "fromTime") || "00:00"}`, { zone: TZ });
    end = DateTime.fromISO(`${toDate}T${str(formData, "toTime") || "23:59"}`, { zone: TZ });
  }
  if (!start.isValid || !end.isValid || end <= start) back("/admin/availability", { error: "Check the dates and times for the blocked period." });
  const clashes = await prisma.booking.count({ where: { status: "CONFIRMED", start: { lt: end.toJSDate() }, end: { gt: start.toJSDate() } } });
  await prisma.blockedTime.create({ data: { start: start.toJSDate(), end: end.toJSDate(), reason: str(formData, "reason") } });
  back("/admin/availability", clashes
    ? { ok: `Time blocked. Heads up: ${clashes} existing booking${clashes > 1 ? "s" : ""} fall in that period — reschedule or cancel them from Bookings.` }
    : { ok: "Time blocked out." });
}

export async function deleteBlock(formData: FormData) {
  await requireAdmin();
  await prisma.blockedTime.delete({ where: { id: str(formData, "id") } });
  back("/admin/availability", { ok: "Blocked time removed." });
}
