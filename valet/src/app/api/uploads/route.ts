import { NextRequest, NextResponse } from "next/server";
import { createUploadUrl } from "@/lib/storage";
import { newUploadSession } from "@/lib/ids";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif" };
const MAX_PHOTOS = 15;

// Returns one-time upload URLs so the browser can send photos straight to storage.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const types: string[] = Array.isArray(body?.types) ? body.types : [];
  const sessionId = typeof body?.sessionId === "string" && /^[a-f0-9-]{36}$/.test(body.sessionId) ? body.sessionId : newUploadSession();
  if (!types.length || types.length > MAX_PHOTOS) return NextResponse.json({ error: `Upload between 1 and ${MAX_PHOTOS} photos` }, { status: 400 });
  try {
    const items = await Promise.all(
      types.map(async (t) => {
        const ext = EXT[t] || "jpg";
        const key = `uploads/${sessionId}/${crypto.randomUUID()}.${ext}`;
        return { key, uploadUrl: await createUploadUrl(key) };
      }),
    );
    return NextResponse.json({ sessionId, items });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Photo storage isn't set up yet" }, { status: 500 });
  }
}
