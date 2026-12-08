import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkPassword, COOKIE, createSession } from "@/lib/auth";
import { config } from "@/lib/config";

export const metadata = { title: "Admin login", robots: { index: false } };

async function login(formData: FormData) {
  "use server";
  const ok = await checkPassword(String(formData.get("password") || ""));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 800));
    redirect("/admin/login?error=1");
  }
  (await cookies()).set(COOKIE, await createSession(), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  redirect("/admin");
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center bg-ink px-4">
      <form action={login} className="card w-full max-w-sm">
        <h1 className="text-xl font-bold">{config.businessName}</h1>
        <p className="mb-5 text-sm text-slate-500">Owner dashboard</p>
        <label className="label" htmlFor="pw">Password</label>
        <input id="pw" name="password" type="password" className="input" autoComplete="current-password" required autoFocus />
        {error && <p className="mt-3 text-sm font-semibold text-red-600">Wrong password.</p>}
        <button className="btn-primary mt-5 w-full">Log in</button>
      </form>
    </main>
  );
}
