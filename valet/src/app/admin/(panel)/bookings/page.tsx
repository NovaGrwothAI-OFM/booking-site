import Link from "next/link";
import type { BookingStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import BookingRow from "@/components/BookingRow";

export const dynamic = "force-dynamic";
const FILTERS: [string, string][] = [["upcoming", "Upcoming"], ["past", "Past"], ["CANCELLED", "Cancelled"], ["COMPLETED", "Completed"], ["all", "All"]];

export default async function Bookings({ searchParams }: { searchParams: Promise<{ f?: string; q?: string }> }) {
  const { f = "upcoming", q = "" } = await searchParams;
  const now = new Date();
  const where =
    f === "upcoming" ? { status: "CONFIRMED" as BookingStatus, end: { gte: now } }
    : f === "past" ? { status: { in: ["CONFIRMED", "COMPLETED"] as BookingStatus[] }, end: { lt: now } }
    : f === "all" ? {}
    : { status: f as BookingStatus };
  const search = q ? { OR: [{ customerName: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }, { ref: { contains: q, mode: "insensitive" as const } }, { vehicleReg: { contains: q, mode: "insensitive" as const } }] } : {};
  const list = await prisma.booking.findMany({
    where: { ...where, ...search },
    orderBy: f === "upcoming" ? { start: "asc" } : { start: "desc" },
    take: 200,
    include: { _count: { select: { photos: true } } },
  });
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Bookings</h1>
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map(([k, l]) => (
          <Link key={k} href={`/admin/bookings?f=${k}`} className={`btn-sm btn ${f === k ? "bg-ink text-white" : "border border-slate-300 bg-white"}`}>{l}</Link>
        ))}
      </div>
      <form className="mb-4 flex gap-2"><input type="hidden" name="f" value={f} /><input name="q" defaultValue={q} className="input" placeholder="Search name, email, reg or reference" /><button className="btn-secondary">Search</button></form>
      <div className="space-y-2">
        {list.length === 0 && <p className="text-slate-600">Nothing here.</p>}
        {list.map((b) => <BookingRow key={b.id} b={b} photos={b._count.photos} />)}
      </div>
    </div>
  );
}
