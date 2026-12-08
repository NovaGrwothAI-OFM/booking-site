import { NextRequest, NextResponse } from "next/server";
import { readLocal, verifyLocal, writeLocal } from "@/lib/storage";

// Development-only stand-in for Supabase Storage signed URLs.
export async function PUT(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const key = p.get("key") || "";
  if (!(await verifyLocal("up", key, p.get("exp") || "", p.get("sig") || "")))
    return NextResponse.json({ error: "Invalid upload link" }, { status: 403 });
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length > 15 * 1024 * 1024) return NextResponse.json({ error: "File too large" }, { status: 413 });
  await writeLocal(key, buf);
  return NextResponse.json({ ok: true });
}

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const key = p.get("key") || "";
  if (!(await verifyLocal("view", key, p.get("exp") || "", p.get("sig") || "")))
    return new NextResponse("Link expired", { status: 403 });
  try {
    const body = await readLocal(key);
    const type = key.endsWith(".png") ? "image/png" : key.endsWith(".webp") ? "image/webp" : "image/jpeg";
    return new NextResponse(new Uint8Array(body), { headers: { "Content-Type": type, "Cache-Control": "private, max-age=3600" } });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
