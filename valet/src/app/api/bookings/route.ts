import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { estimateEnd, lockAndCheckSlot, SlotError } from "@/lib/availability";
import { isSafeKey, objectExists } from "@/lib/storage";
import { newRef, newToken } from "@/lib/ids";
import { sendNewBookingEmails } from "@/lib/emails";
import type { ServiceSnapshot } from "@/lib/config";

const schema = z.object({
  vehicle: z.object({
    make: z.string().trim().min(1).max(80),
    model: z.string().trim().min(1).max(80),
    year: z.string().trim().min(1).max(20),
    manual: z.boolean().default(false),
    reg: z.string().trim().max(12).default(""),
  }),
  serviceIds: z.array(z.string()).min(1).max(20),
  wrap: z.object({ colour: z.string().max(100).default(""), finish: z.string().max(60).default(""), parts: z.array(z.string().max(60)).max(30).default([]) }).default({ colour: "", finish: "", parts: [] }),
  notes: z.string().max(3000).default(""),
  photos: z.array(z.object({ key: z.string(), filename: z.string().max(200), contentType: z.string().max(60), label: z.string().max(60).default("") })).max(15).default([]),
  start: z.string().min(10),
  customer: z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(200),
    phone: z.string().trim().min(7).max(30),
  }),
  website: z.string().max(0).optional(), // honeypot – bots fill this in
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the form: " + parsed.error.issues.map((i) => i.path.join(".")).join(", ") }, { status: 400 });
  const d = parsed.data;

  const services = await prisma.service.findMany({ where: { id: { in: d.serviceIds }, active: true }, orderBy: { sortOrder: "asc" } });
  if (services.length !== new Set(d.serviceIds).size) return NextResponse.json({ error: "One of the services is no longer available. Please refresh." }, { status: 400 });

  for (const p of d.photos) {
    if (!isSafeKey(p.key) || !(await objectExists(p.key))) return NextResponse.json({ error: "A photo didn't upload properly. Please remove it and try again." }, { status: 400 });
  }

  const snapshot: ServiceSnapshot[] = services.map((s) => ({ id: s.id, name: s.name, pricePence: s.pricePence, durationMins: s.durationMins, isWrap: s.isWrap }));
  const isQuote = services.some((s) => s.pricePence == null);
  const durationMins = services.reduce((a, s) => a + s.durationMins, 0);
  const pricePence = isQuote ? null : services.reduce((a, s) => a + (s.pricePence ?? 0), 0);
  const hasWrap = services.some((s) => s.isWrap);

  try {
    const booking = await prisma.$transaction(async (tx) => {
      const time = isQuote ? await estimateEnd(d.start, durationMins) : await lockAndCheckSlot(tx, d.start, durationMins, { strict: true });
      return tx.booking.create({
        data: {
          ref: newRef(),
          token: newToken(),
          kind: isQuote ? "QUOTE" : "BOOKING",
          status: isQuote ? "PENDING" : "CONFIRMED",
          customerName: d.customer.name,
          email: d.customer.email.toLowerCase(),
          phone: d.customer.phone,
          vehicleMake: d.vehicle.make,
          vehicleModel: d.vehicle.model,
          vehicleYear: d.vehicle.year,
          vehicleManual: d.vehicle.manual,
          vehicleReg: d.vehicle.reg.toUpperCase(),
          services: snapshot,
          wrapColour: hasWrap ? d.wrap.colour : "",
          wrapFinish: hasWrap ? d.wrap.finish : "",
          wrapParts: hasWrap ? d.wrap.parts : [],
          notes: d.notes,
          start: time.start,
          end: time.end,
          durationMins,
          pricePence,
          photos: { create: d.photos.map((p) => ({ storageKey: p.key, filename: p.filename, contentType: p.contentType, label: p.label })) },
        },
      });
    }, { timeout: 15000 });

    const mails = await sendNewBookingEmails(booking, d.photos.length);
    if (!mails[0].ok) console.error("Owner notification failed for", booking.ref, mails[0].error);
    return NextResponse.json({ token: booking.token, ref: booking.ref, kind: booking.kind });
  } catch (e) {
    if (e instanceof SlotError) return NextResponse.json({ error: e.message, slotTaken: true }, { status: 409 });
    console.error(e);
    return NextResponse.json({ error: "Something went wrong saving your booking. Please try again." }, { status: 500 });
  }
}
