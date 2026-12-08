import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { lockAndCheckSlot, SlotError } from "@/lib/availability";
import { sendQuoteAcceptedEmail, sendStatusEmail } from "@/lib/emails";

// Customer accepts a quote. Optionally picks a new time if the proposed one has gone.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const b = await prisma.booking.findUnique({ where: { token: String(body.token || "") } });
  if (!b || b.status !== "QUOTED") return NextResponse.json({ error: "This quote can no longer be accepted." }, { status: 400 });
  const startIso = typeof body.start === "string" ? body.start : b.start?.toISOString();
  if (!startIso) return NextResponse.json({ error: "Please choose a time." }, { status: 400 });
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const t = await lockAndCheckSlot(tx, startIso, b.durationMins, { strict: !!body.start, excludeId: b.id });
      return tx.booking.update({ where: { id: b.id }, data: { status: "CONFIRMED", start: t.start, end: t.end } });
    });
    await Promise.all([sendStatusEmail(updated, "confirmed"), sendQuoteAcceptedEmail(updated)]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof SlotError) return NextResponse.json({ error: e.message, slotTaken: true }, { status: 409 });
    console.error(e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
