import Link from "next/link";
import { config } from "@/lib/config";

export default function SiteHeader({ showBook = true }: { showBook?: boolean }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-ink text-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight">{config.businessName}</Link>
        {showBook && <Link href="/book" className="btn-primary btn-sm">Book Your Car In</Link>}
      </div>
    </header>
  );
}
