import { prisma } from "@/lib/db";
import BookingRow from "@/components/BookingRow";

export const dynamic = "force-dynamic";

export default async function Enquiries() {
  const [pending, quoted, declined] = await Promise.all([
    prisma.booking.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { _count: { select: { photos: true } } } }),
    prisma.booking.findMany({ where: { status: "QUOTED" }, orderBy: { updatedAt: "desc" }, include: { _count: { select: { photos: true } } } }),
    prisma.booking.findMany({ where: { status: "DECLINED" }, orderBy: { updatedAt: "desc" }, take: 20, include: { _count: { select: { photos: true } } } }),
  ]);
  const Section = ({ title, hint, list }: { title: string; hint: string; list: typeof pending }) => (
    <section className="mb-8">
      <h2 className="text-lg font-bold">{title} <span className="text-slate-400">({list.length})</span></h2>
      <p className="mb-3 text-sm text-slate-500">{hint}</p>
      <div className="space-y-2">{list.length ? list.map((b) => <BookingRow key={b.id} b={b} photos={b._count.photos} />) : <p className="text-sm text-slate-500">None.</p>}</div>
    </section>
  );
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Enquiries &amp; quotes</h1>
      <Section title="Needs a quote" hint="Open one to view photos, then send a quote or confirm it straight into your diary." list={pending} />
      <Section title="Quote sent – waiting for customer" hint="The customer can accept from their email; it then goes straight into your diary." list={quoted} />
      <Section title="Declined" hint="Recently declined enquiries." list={declined} />
    </div>
  );
}
