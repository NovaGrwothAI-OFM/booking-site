import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { createViewUrl } from "@/lib/storage";
import { config } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Car photos", robots: { index: false } };

// Secure (unguessable link) gallery used in the owner's notification email.
export default async function PhotosPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const b = await prisma.booking.findUnique({ where: { token }, include: { photos: { orderBy: { createdAt: "asc" } } } });
  if (!b) notFound();
  const photos = await Promise.all(b.photos.map(async (p) => ({ ...p, url: await createViewUrl(p.storageKey) })));
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <p className="text-sm text-slate-500">{config.businessName} · {b.ref}</p>
      <h1 className="text-2xl font-bold">{b.customerName} – {b.vehicleYear} {b.vehicleMake} {b.vehicleModel}</h1>
      <p className="mb-6 text-slate-600">{photos.length} photo{photos.length === 1 ? "" : "s"}. Tap a photo to open it full size.</p>
      {photos.length === 0 && <p>No photos were uploaded.</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((p) => (
          <a key={p.id} href={p.url} target="_blank" rel="noopener" className="card block !p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={p.label} className="aspect-[4/3] w-full rounded-lg object-cover" />
            <div className="px-1 pt-2 text-sm font-semibold">{p.label || p.filename}</div>
          </a>
        ))}
      </div>
    </main>
  );
}
