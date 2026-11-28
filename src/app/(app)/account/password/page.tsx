import { getSession, hashPassword, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";

export const metadata = { title: "Change Password" };

async function changePassword(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session) redirect("/login");
  const current = String(formData.get("current") || "");
  const next = String(formData.get("next") || "");
  if (!current || !next) redirect("/account/password?error=missing");
  if (next.length < 8) redirect("/account/password?error=weak");
  const user = await db.user.findUnique({ where: { id: session.id } });
  if (!user || !(await verifyPassword(current, user.passwordHash))) redirect("/account/password?error=current");
  await db.user.update({ where: { id: session.id }, data: { passwordHash: await hashPassword(next) } });
  redirect("/account/password?saved=1");
}

export default async function ChangePasswordPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { saved, error } = await searchParams;
  return (
    <div className="max-w-xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Account</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Change password</h1>
      {saved && <div className="mt-4 rounded-xl border border-success/20 bg-success/10 p-4 text-sm text-success">Password updated.</div>}
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm text-danger">{error === "current" ? "Current password is incorrect." : error === "weak" ? "New password must be at least 8 characters." : "Please fill all fields."}</div>}
      <form action={changePassword} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <div><label className="mb-1.5 block text-sm font-medium">Current password</label><input name="current" type="password" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">New password</label><input name="next" type="password" required minLength={8} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Update password</button>
      </form>
    </div>
  );
}
