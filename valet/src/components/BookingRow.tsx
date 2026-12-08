import Link from "next/link";
import type { Booking } from "@prisma/client";
import StatusBadge from "./StatusBadge";
import { fmtRange } from "@/lib/time";
import { formatPrice, ServiceSnapshot } from "@/lib/config";

export default function BookingRow({ b, photos }: { b: Booking; photos?: number }) {
  const services = (b.services as ServiceSnapshot[]).map((s) => s.name).join(", ");
  return (
    <Link href={`/admin/bookings/${b.id}`} className="card flex flex-col gap-1 !p-4 transition hover:border-brand sm:flex-row sm:items-center sm:gap-4">
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold">{b.customerName}</span>
          <StatusBadge status={b.status} />
          {b.kind === "QUOTE" && <span className="badge bg-purple-100 text-purple-800">Quote job</span>}
        </div>
        <div className="text-sm text-slate-600">{b.vehicleYear} {b.vehicleMake} {b.vehicleModel} · {services}</div>
      </div>
      <div className="text-sm sm:text-right">
        <div className="font-semibold">{fmtRange(b.start, b.end)}</div>
        <div className="text-slate-500">{b.pricePence != null ? formatPrice(b.pricePence) : "To quote"}{photos != null ? ` · ${photos} photo${photos === 1 ? "" : "s"}` : ""}</div>
      </div>
    </Link>
  );
}
