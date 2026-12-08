import type { Service } from "@prisma/client";
import { prisma } from "@/lib/db";
import { deleteService, saveService } from "../../actions";
import Flash from "@/components/Flash";
import { formatDuration, formatPrice } from "@/lib/config";

export const dynamic = "force-dynamic";

function ServiceForm({ s }: { s?: Service }) {
  const isQuote = s ? s.pricePence == null : false;
  return (
    <form action={saveService} className="grid gap-3 sm:grid-cols-6">
      <input type="hidden" name="id" value={s?.id ?? ""} />
      <div className="sm:col-span-4"><label className="label">Name</label><input name="name" className="input" defaultValue={s?.name} required /></div>
      <div className="sm:col-span-2"><label className="label">Order</label><input name="sortOrder" type="number" className="input" defaultValue={s?.sortOrder ?? 99} /></div>
      <div className="sm:col-span-6"><label className="label">Description</label><textarea name="description" className="input min-h-16" defaultValue={s?.description} /></div>
      <div className="sm:col-span-3">
        <span className="label">Pricing</span>
        <div className="flex flex-col gap-2 text-sm">
          <label className="flex items-center gap-2"><input type="radio" name="priceType" value="fixed" defaultChecked={!isQuote} /> Fixed price, booked instantly</label>
          <label className="flex items-center gap-2"><input type="radio" name="priceType" value="quote" defaultChecked={isQuote} /> “Request a quote” (I review first)</label>
        </div>
      </div>
      <div className="sm:col-span-3"><label className="label">Price (£) – for fixed price</label><input name="price" inputMode="decimal" className="input" defaultValue={s?.pricePence != null ? (s.pricePence / 100).toString() : ""} /></div>
      <div className="sm:col-span-3"><label className="label">Duration (hours of work)</label><input name="durationHours" type="number" step="0.25" min="0.25" className="input" defaultValue={s ? s.durationMins / 60 : 2} required />
        <p className="mt-1 text-xs text-slate-500">Longer than a working day? It carries over to the next working day automatically.</p></div>
      <div className="flex flex-col justify-center gap-2 text-sm sm:col-span-3">
        <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={s ? s.active : true} /> Show on booking form</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="isWrap" defaultChecked={s?.isWrap} /> Ask for wrap colour, finish &amp; parts</label>
      </div>
      <div className="flex gap-2 sm:col-span-6">
        <button className="btn-primary btn-sm">{s ? "Save changes" : "Add service"}</button>
      </div>
    </form>
  );
}

export default async function Services({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const flash = await searchParams;
  const services = await prisma.service.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Services, prices &amp; durations</h1>
      <Flash {...flash} />
      {services.map((s) => (
        <details key={s.id} className="card">
          <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
            <span className="font-bold">{s.name} {!s.active && <span className="badge bg-slate-200 text-slate-600">Hidden</span>}</span>
            <span className="text-sm text-slate-600">{formatPrice(s.pricePence)} · {formatDuration(s.durationMins)}</span>
          </summary>
          <div className="mt-4 border-t border-slate-100 pt-4">
            <ServiceForm s={s} />
            <form action={deleteService} className="mt-3">
              <input type="hidden" name="id" value={s.id} />
              <button className="text-sm font-semibold text-red-600">Delete service</button>
            </form>
          </div>
        </details>
      ))}
      <div className="card border-blue-200">
        <h2 className="mb-3 font-bold">Add a new service</h2>
        <ServiceForm />
      </div>
    </div>
  );
}
