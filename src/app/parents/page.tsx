import { SignJWT } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/auth";

export const metadata = { title: "Parent Login" };
export const instant = false;
const secret = new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret-change-me");

async function parentLogin(formData: FormData) {
  "use server";
  const phone = String(formData.get("phone") || "").trim();
  const password = String(formData.get("password") || "");
  if (!phone || !password) redirect("/parents?error=missing");
  if (phone.length < 7) redirect("/parents?error=invalid");
  const guardian = await db.guardian.findFirst({ where: { phone } });
  if (!guardian || !guardian.passwordHash) redirect("/parents?error=1");
  const ok = await verifyPassword(password, guardian.passwordHash);
  if (!ok) redirect("/parents?error=1");
  const token = await new SignJWT({ gid: guardian.id, schoolId: guardian.schoolId, name: guardian.name })
    .setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(secret);
  const jar = await cookies();
  jar.set("vx_parent", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
  redirect("/parents/home");
}

export default async function ParentLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="min-h-screen bg-bg px-4 py-16"><div className="mx-auto max-w-md rounded-3xl border border-border bg-surface p-8 shadow-[var(--shadow)]">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Parent Portal</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">See your child's results</h1>
      <p className="mt-2 text-sm text-muted">Sign in with the phone number and password provided by the school.</p>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm text-danger">{error === "missing" ? "Phone and password are required." : error === "invalid" ? "Enter a valid phone number." : "Invalid phone number or password."}</div>}
      <form action={parentLogin} className="mt-6 space-y-4">
        <div><label className="mb-1.5 block text-sm font-medium">Phone number</label><input name="phone" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Password</label><input name="password" type="password" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <button className="h-11 w-full rounded-xl bg-primary text-sm font-semibold text-white">Sign in</button>
      </form>
    </div></main>
  );
}
