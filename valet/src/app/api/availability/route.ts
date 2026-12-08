import { NextRequest, NextResponse } from "next/server";
import { DateTime } from "luxon";
import { getAvailability } from "@/lib/availability";
import { prisma } from "@/lib/db";
import { TZ } from "@/lib/config";

export const dynamic = "force-dynamic";

// GET /api/availability?month=2026-12&services=id1,id2   (or &token=<booking token> for quote acceptance)
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const month = DateTime.fromFormat(p.get("month") || "", "yyyy-MM", { zone: TZ });
  if (!month.isValid) return NextResponse.json({ error: "Bad month" }, { status: 400 });
  let mins = 0;
  let excludeId: string | undefined;
  const token = p.get("token");
  if (token) {
    const b = await prisma.booking.findUnique({ where: { token } });
    if (!b) return NextResponse.json({ error: "Not found" }, { status: 404 });
    mins = b.durationMins;
    excludeId = b.id;
  } else {
    const ids = (p.get("services") || "").split(",").filter(Boolean);
    const services = await prisma.service.findMany({ where: { id: { in: ids }, active: true } });
    mins = services.reduce((a, s) => a + s.durationMins, 0);
  }
  if (!mins) return NextResponse.json({ error: "Choose a service first" }, { status: 400 });
  const days = await getAvailability(month.startOf("month").toISODate()!, month.endOf("month").toISODate()!, mins, excludeId);
  return NextResponse.json({ days, durationMins: mins });
}
