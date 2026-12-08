import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, verifySession } from "@/lib/auth";

export async function requireAdmin() {
  const c = await cookies();
  if (!(await verifySession(c.get(COOKIE)?.value))) redirect("/admin/login");
}
