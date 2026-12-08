import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { prisma } from "@/lib/db";
import { config, formatDuration, formatPrice } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function Home() {
  const services = await prisma.service.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
  return (
    <>
      <SiteHeader />
      <section className="bg-gradient-to-b from-ink to-slate-800 text-white">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:py-24">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-300">Car detailing &amp; wrapping</p>
          <h1 className="max-w-2xl text-4xl font-extrabold leading-tight sm:text-5xl">Showroom finish, booked in minutes.</h1>
          <p className="mt-4 max-w-xl text-lg text-slate-300">
            Pick your car, choose what you want done, send a few photos and grab a time that suits you. Fixed-price jobs are confirmed instantly.
          </p>
          <Link href="/book" className="btn-primary mt-8 px-8 py-4 text-lg">Book Your Car In →</Link>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12">
        <h2 className="mb-6 text-2xl font-bold">Services</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <div key={s.id} className="card flex flex-col">
              <h3 className="text-lg font-bold">{s.name}</h3>
              {s.description && <p className="mt-1 flex-1 text-sm text-slate-600">{s.description}</p>}
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="font-bold text-brand">{s.pricePence == null ? "Quote on request" : `From ${formatPrice(s.pricePence)}`}</span>
                <span className="text-slate-500">approx. {formatDuration(s.durationMins)}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link href="/book" className="btn-primary px-8 py-4 text-lg">Book Your Car In</Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} {config.businessName}
        {config.businessPhone && <> · <a href={`tel:${config.businessPhone}`}>{config.businessPhone}</a></>}
        {config.businessEmail && <> · <a href={`mailto:${config.businessEmail}`}>{config.businessEmail}</a></>}
      </footer>
    </>
  );
}
