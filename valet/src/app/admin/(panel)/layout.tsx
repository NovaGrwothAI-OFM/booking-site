import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE } from "@/lib/auth";
import { config } from "@/lib/config";
import { requireAdmin } from "../session";
import { prisma } from "@/lib/db";

async function logout() {
  "use server";
  (await cookies()).delete(COOKIE);
  redirect("/admin/login");
}

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const pending = await prisma.booking.count({ where: { status: "PENDING" } });
  const nav = [
    ["/admin", "Dashboard"],
    ["/admin/bookings", "Bookings"],
    ["/admin/enquiries", `Enquiries${pending ? ` (${pending})` : ""}`],
    ["/admin/services", "Services"],
    ["/admin/availability", "Availability"],
  ];
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 bg-ink text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/admin" className="font-bold">{config.businessName} <span className="font-normal text-slate-400">· Admin</span></Link>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/book" target="_blank" className="hidden text-slate-300 hover:text-white sm:inline">View booking form ↗</Link>
            <form action={logout}><button className="text-slate-300 hover:text-white">Log out</button></form>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 pb-2 text-sm">
          {nav.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded-lg px-3 py-2 font-semibold text-slate-200 hover:bg-slate-700">{label}</Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
