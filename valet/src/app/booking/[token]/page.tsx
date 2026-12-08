import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import StatusBadge from "@/components/StatusBadge";
import { prisma } from "@/lib/db";
import { config, formatDuration, formatPrice, ServiceSnapshot } from "@/lib/config";
import { fmtRange } from "@/lib/time";
import AcceptQuote from "./AcceptQuote";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your booking", robots: { index: false } };

export default async function BookingPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ new?: string }> }) {
  const { token } = await params;
  const { new: isNew } = await searchParams;
  const b = await prisma.booking.findUnique({ where: { token }, include: { _count: { select: { photos: true } } } });
  if (!b) notFound();
  const services = b.services as ServiceSnapshot[];

  const heading = {
    CONFIRMED: "You're booked in!",
    PENDING: "Quote request sent",
    QUOTED: "Your quote is ready",
    CANCELLED: "Booking cancelled",
    DECLINED: "Quote request declined",
    COMPLETED: "Job completed – thank you!",
  }[b.status];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-8">
        {isNew && <div className="mb-4 text-5xl">{b.status === "CONFIRMED" ? "✅" : "📨"}</div>}
        <div className="mb-2 flex items-center gap-3"><h1 className="text-2xl font-bold">{heading}</h1><StatusBadge status={b.status} /></div>
        {b.status === "CONFIRMED" && <p className="text-slate-600">A confirmation email is on its way to <b>{b.email}</b>.</p>}
        {b.status === "PENDING" && (
          <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
            Thanks! We&apos;ll review your details and photos and email <b>{b.email}</b> with a price. Your preferred time is <b>pending our approval</b> and isn&apos;t booked in yet.
          </p>
        )}

        {b.status === "QUOTED" && (
          <div className="card mt-4 border-blue-300">
            <p className="text-sm text-slate-600">Your quote</p>
            <p className="text-4xl font-extrabold text-brand">{formatPrice(b.pricePence)}</p>
            {b.quoteMessage && <p className="mt-3 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm">{b.quoteMessage}</p>}
            <AcceptQuote token={b.token} proposed={b.start?.toISOString() ?? null} proposedLabel={fmtRange(b.start, b.end)} />
          </div>
        )}

        <dl className="card mt-6 divide-y divide-slate-100 !p-0 text-sm">
          {[
            ["Reference", b.ref],
            ["Car", `${b.vehicleYear} ${b.vehicleMake} ${b.vehicleModel}${b.vehicleReg ? ` (${b.vehicleReg})` : ""}`],
            ["Services", services.map((s) => `${s.name} – ${formatPrice(s.pricePence)}`).join("\n")],
            ...(b.wrapParts.length ? [["Wrap", [b.wrapColour && `Colour: ${b.wrapColour}`, b.wrapFinish && `Finish: ${b.wrapFinish}`, `Parts: ${b.wrapParts.join(", ")}`].filter(Boolean).join("\n")]] : []),
            [b.status === "CONFIRMED" || b.status === "COMPLETED" ? "Time (UK)" : "Preferred time (UK)", fmtRange(b.start, b.end)],
            ["Estimated duration", formatDuration(b.durationMins)],
            ["Price", b.pricePence != null ? formatPrice(b.pricePence) : "To be quoted"],
            ["Photos", `${b._count.photos} uploaded`],
            ...(b.notes ? [["Notes", b.notes]] : []),
          ].map(([k, v]) => (
            <div key={k} className="flex gap-3 px-4 py-3"><dt className="w-36 shrink-0 text-slate-500">{k}</dt><dd className="whitespace-pre-line font-medium">{v}</dd></div>
          ))}
        </dl>
        <p className="mt-6 text-sm text-slate-500">
          Need to change something? Reply to your confirmation email{config.businessPhone ? ` or call ${config.businessPhone}` : ""}.
        </p>
      </main>
    </>
  );
}
