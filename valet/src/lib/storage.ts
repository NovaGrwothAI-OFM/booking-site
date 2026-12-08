import "server-only";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { promises as fs } from "fs";
import path from "path";
import { hmac } from "./auth";
import { config } from "./config";

/**
 * Photo storage. In production photos go to a private Supabase Storage bucket and are
 * uploaded straight from the customer's browser (so big phone photos never hit the server
 * size limit). Locally (STORAGE_DRIVER=local) they are written to ./.uploads.
 */
const driver = process.env.STORAGE_DRIVER === "local" ? "local" : "supabase";
const bucket = process.env.SUPABASE_BUCKET || "car-photos";
const LOCAL_DIR = path.join(process.cwd(), ".uploads");

let sb: SupabaseClient | null = null;
function supabase() {
  if (!sb) {
    const url = process.env.SUPABASE_URL, k = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !k) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (or STORAGE_DRIVER=local)");
    sb = createClient(url, k, { auth: { persistSession: false } });
  }
  return sb;
}

export const isSafeKey = (key: string) => /^uploads\/[a-zA-Z0-9-]+\/[a-zA-Z0-9._-]+$/.test(key);

/** A URL the browser can PUT the file body to. */
export async function createUploadUrl(key: string): Promise<string> {
  if (driver === "local") {
    const exp = Date.now() + 1000 * 60 * 60;
    const sig = await hmac(`up:${key}:${exp}`);
    return `/api/uploads/local?key=${encodeURIComponent(key)}&exp=${exp}&sig=${sig}`;
  }
  let { data, error } = await supabase().storage.from(bucket).createSignedUploadUrl(key);
  if (error && /not found/i.test(error.message)) {
    // first run: create the private bucket automatically
    await supabase().storage.createBucket(bucket, { public: false, fileSizeLimit: "15MB" });
    ({ data, error } = await supabase().storage.from(bucket).createSignedUploadUrl(key));
  }
  if (error || !data) throw new Error("Could not create upload URL: " + error?.message);
  return data.signedUrl;
}

/** Short-lived URL to view a photo. */
export async function createViewUrl(key: string, seconds = 60 * 60): Promise<string> {
  if (driver === "local") {
    const exp = Date.now() + seconds * 1000;
    const sig = await hmac(`view:${key}:${exp}`);
    return `${config.siteUrl}/api/uploads/local?key=${encodeURIComponent(key)}&exp=${exp}&sig=${sig}`;
  }
  const { data, error } = await supabase().storage.from(bucket).createSignedUrl(key, seconds);
  if (error || !data) throw new Error("Could not create photo URL: " + error?.message);
  return data.signedUrl;
}

export async function objectExists(key: string): Promise<boolean> {
  if (driver === "local") {
    try { await fs.access(path.join(LOCAL_DIR, key)); return true; } catch { return false; }
  }
  const dir = key.split("/").slice(0, -1).join("/");
  const name = key.split("/").pop()!;
  const { data } = await supabase().storage.from(bucket).list(dir, { search: name });
  return !!data?.some((f) => f.name === name);
}

// ---- local driver helpers (used by /api/uploads/local) ----
export async function verifyLocal(kind: "up" | "view", key: string, exp: string, sig: string) {
  if (driver !== "local" || !isSafeKey(key) || Number(exp) < Date.now()) return false;
  return (await hmac(`${kind}:${key}:${exp}`)) === sig;
}
export async function writeLocal(key: string, body: Buffer) {
  const p = path.join(LOCAL_DIR, key);
  await fs.mkdir(path.dirname(p), { recursive: true });
  await fs.writeFile(p, body);
}
export async function readLocal(key: string) {
  return fs.readFile(path.join(LOCAL_DIR, key));
}
