import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { createViewUrl } from "@/lib/storage";
import { formatDuration, formatPrice, ServiceSnapshot } from "@/lib/config";
import { fmtDateTime, fmtRange, london } from "@/lib/time";
import { updateBooking } from "../../../actions";
import StatusBadge from "@/components/StatusBadge";
import Flash from "@/components/Flash";

export const dynamic = "force-dynamic";

const local = (d: Date | null) => (d ? london(d).toFormat("yyyy-MM-dd'T'HH:mm") : "");
const pounds = (p: number | null) => (p == null ? "" : (p / 100).toFixed(2).replace(/\.00$/, ""));

export default async function BookingDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; ok?: string }> }) {
  const { id } = await params;
  const flash = await searchParams;
  const b = await prisma.booking.findUnique({ where: { id }, include: { photos: { orderBy: { createdAt: "asc" } } } });
  if (!b) notFound();
  const photos = await Promise.all(b.photos.map(async (p) => ({ ...p, url: await createViewUrl(p.storageKey).catch(() => "") })));
  const services = b.services as ServiceSnapshot[];
  const open = b.status === "PENDING" || b.status === "QUOTED";

  const TimeFields = () => (
    <div className="grid gap-3 sm:grid-cols-2">
      <div><label className="label">Date &amp; start time (UK)</label><input type="datetime-local" name="start" className="input" defaultValue={local(b.start)} required /></div>
      <div><label className="label">Duration (minutes)</label><input type="number" name="durationMins" min={15} step={15} className="input" defaultValue={b.durationMins} /></div>
    </div>
  );
  const Notify = ({ label = "Email the customer", def = true }) => (
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="notify" defaultChecked={def} className="h-4 w-4" /> {label}</label>
  );

  return (
    <div className="space-y-6">
      <Link href="/admin/bookings" className="text-sm font-semibold text-brand">← All bookings</Link>
      <Flash {...flash} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{b.customerName}</h1>
        <StatusBadge status={b.status} />
        {b.kind === "QUOTE" && <span className="badge bg-purple-100 text-purple-800">Quote job</span>}
        <span className="text-sm text-slate-500">{b.ref}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <dl className="card divide-y divide-slate-100 !p-0 text-sm">
            {[
              ["Phone", <a key="p" className="font-semibold text-brand" href={`tel:${b.phone}`}>{b.phone}</a>],
              ["Email", <a key="e" className="font-semibold text-brand" href={`mailto:${b.email}`}>{b.email}</a>],
              ["Car", `${b.vehicleYear} ${b.vehicleMake} ${b.vehicleModel}${b.vehicleReg ? ` · ${b.vehicleReg}` : ""}${b.vehicleManual ? " (entered manually)" : ""}`],
              ["Services", services.map((s) => `${s.name} – ${formatPrice(s.pricePence)} (${formatDuration(s.durationMins)})`).join("\n")],
              ...(b.wrapParts.length || b.wrapColour ? [["Wrap", `Colour: ${b.wrapColour || "-"}\nFinish: ${b.wrapFinish || "-"}\nParts: ${b.wrapParts.join(", ") || "-"}`]] : []),
              [b.status === "CONFIRMED" ? "Booked for" : "Preferred time", fmtRange(b.start, b.end)],
              ["Duration", formatDuration(b.durationMins)],
              ["Price", b.pricePence != null ? formatPrice(b.pricePence) : "To be quoted"],
              ...(b.quoteMessage ? [["Quote message", b.quoteMessage]] : []),
              ["Customer notes", b.notes || "—"],
              ["Received", fmtDateTime(b.createdAt)],
            ].map(([k, v]) => (
              <div key={k as string} className="flex gap-3 px-4 py-3"><dt className="w-32 shrink-0 text-slate-500">{k}</dt><dd className="flex-1 whitespace-pre-line font-medium">{v}</dd></div>
            ))}
          </dl>

          <section>
            <h2 className="mb-3 text-lg font-bold">Photos ({photos.length})</h2>
            {photos.length === 0 ? <p className="text-sm text-slate-500">No photos uploaded.</p> : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((p) => (
                  <a key={p.id} href={p.url} target="_blank" rel="noopener" className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={p.label} className="aspect-[4/3] w-full object-cover" />
                    <div className="px-2 py-1.5 text-xs font-semibold">{p.label || p.filename}</div>
                  </a>
                ))}
              </div>
            )}
          </section>

          <form action={updateBooking} className="card space-y-3">
            <input type="hidden" name="id" value={b.id} /><input type="hidden" name="action" value="notes" />
            <label className="label">Private notes (only you see these)</label>
            <textarea name="adminNotes" className="input min-h-24" defaultValue={b.adminNotes} />
            <button className="btn-secondary btn-sm">Save notes</button>
          </form>
        </div>

        <div className="space-y-4">
          {open && (
            <form action={updateBooking} className="card space-y-3 border-blue-300">
              <h3 className="font-bold">Send a quote</h3>
              <input type="hidden" name="id" value={b.id} /><input type="hidden" name="action" value="quote" />
              <div><label className="label">Quote price (£)</label><input name="price" inputMode="decimal" className="input" defaultValue={pounds(b.pricePence)} required placeholder="e.g. 450" /></div>
              <TimeFields />
              <div><label className="label">Message to customer (optional)</label><textarea name="message" className="input min-h-20" defaultValue={b.quoteMessage} placeholder="What's included, deposit, etc." /></div>
              <p className="text-xs text-slate-500">The customer gets an email with an “Accept quote &amp; book” button. Once they accept, it goes straight into your diary.</p>
              <button className="btn-primary w-full">Send quote</button>
            </form>
          )}

          {open && (
            <form action={updateBooking} className="card space-y-3">
              <h3 className="font-bold">Confirm booking now</h3>
              <p className="text-xs text-slate-500">Already agreed a price (e.g. by phone)? Put it straight in the diary.</p>
              <input type="hidden" name="id" value={b.id} /><input type="hidden" name="action" value="confirm" />
              <div><label className="label">Agreed price (£)</label><input name="price" inputMode="decimal" className="input" defaultValue={pounds(b.pricePence)} required /></div>
              <TimeFields />
              <div><label className="label">Message (optional)</label><textarea name="message" className="input min-h-16" /></div>
              <Notify label="Email the customer a confirmation" />
              <button className="btn-primary w-full">Confirm booking</button>
            </form>
          )}

          {b.status === "CONFIRMED" && (
            <form action={updateBooking} className="card space-y-3">
              <h3 className="font-bold">Reschedule</h3>
              <input type="hidden" name="id" value={b.id} /><input type="hidden" name="action" value="reschedule" />
              <TimeFields />
              <div><label className="label">Message (optional)</label><textarea name="message" className="input min-h-16" /></div>
              <Notify />
              <button className="btn-primary w-full">Move booking</button>
            </form>
          )}

          {b.status === "CONFIRMED" && b.end && b.end < new Date() && (
            <form action={updateBooking} className="card">
              <input type="hidden" name="id" value={b.id} /><input type="hidden" name="action" value="complete" />
              <button className="btn-secondary w-full">Mark as completed</button>
            </form>
          )}

          {(b.status === "CONFIRMED" || open) && (
            <form action={updateBooking} className="card space-y-3 border-red-200">
              <h3 className="font-bold text-red-700">{b.status === "CONFIRMED" ? "Cancel booking" : "Decline enquiry"}</h3>
              <input type="hidden" name="id" value={b.id} /><input type="hidden" name="action" value={b.status === "CONFIRMED" ? "cancel" : "decline"} />
              <div><label className="label">Message (optional)</label><textarea name="message" className="input min-h-16" /></div>
              <Notify />
              <button className="btn-danger w-full">{b.status === "CONFIRMED" ? "Cancel booking" : "Decline"}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
