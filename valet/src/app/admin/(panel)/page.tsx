import Link from "next/link";
import { DateTime } from "luxon";
import { prisma } from "@/lib/db";
import { TZ, config } from "@/lib/config";
import BookingRow from "@/components/BookingRow";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const now = new Date();
  const [upcoming, pending, quoted, servicesCount] = await Promise.all([
    prisma.booking.findMany({ where: { status: "CONFIRMED", end: { gte: now } }, orderBy: { start: "asc" }, take: 50, include: { _count: { select: { photos: true } } } }),
    prisma.booking.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "desc" }, include: { _count: { select: { photos: true } } } }),
    prisma.booking.findMany({ where: { status: "QUOTED" }, orderBy: { createdAt: "desc" } }),
    prisma.service.count({ where: { active: true } }),
  ]);
  const byDay = new Map<string, typeof upcoming>();
  for (const b of upcoming) {
    const k = DateTime.fromJSDate(b.start!).setZone(TZ).toFormat("cccc d LLLL");
    byDay.set(k, [...(byDay.get(k) || []), b]);
  }
  const todayKey = DateTime.now().setZone(TZ).toFormat("cccc d LLLL");

  return (
    <div className="space-y-8">
      {(!config.businessEmail || process.env.EMAIL_PROVIDER === "console" || !process.env.EMAIL_PROVIDER) && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <b>Emails aren&apos;t fully set up yet.</b> Set BUSINESS_EMAIL and an email provider (see the setup guide) so you get notified about new bookings.
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Upcoming bookings", upcoming.length, "/admin/bookings"],
          ["Enquiries to review", pending.length, "/admin/enquiries"],
          ["Quotes awaiting customer", quoted.length, "/admin/enquiries"],
          ["Active services", servicesCount, "/admin/services"],
        ].map(([l, n, h]) => (
          <Link key={l as string} href={h as string} className="card !p-4 hover:border-brand">
            <div className="text-3xl font-extrabold">{n as number}</div>
            <div className="text-sm text-slate-600">{l}</div>
          </Link>
        ))}
      </div>

      {pending.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Enquiries waiting for you</h2>
          <div className="space-y-2">{pending.map((b) => <BookingRow key={b.id} b={b} photos={b._count.photos} />)}</div>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Upcoming diary</h2>
          <Link href="/admin/availability" className="btn-secondary btn-sm">Block out time</Link>
        </div>
        {upcoming.length === 0 && <p className="text-slate-600">No upcoming bookings yet. Share your booking link: <Link className="font-semibold text-brand" href="/book">{config.siteUrl}/book</Link></p>}
        <div className="space-y-6">
          {[...byDay.entries()].map(([day, list]) => (
            <div key={day}>
              <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">{day === todayKey ? `Today · ${day}` : day}</h3>
              <div className="space-y-2">{list.map((b) => <BookingRow key={b.id} b={b} photos={b._count.photos} />)}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
