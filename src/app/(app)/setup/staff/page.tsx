import { db } from "@/lib/db";
import { getSession, hashPassword } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "Staff" };

async function addStaff(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const firstName = String(formData.get("firstName") || "").trim();
  const lastName = String(formData.get("lastName") || "").trim();
  const password = String(formData.get("password") || "Vindex@1234");
  const role = String(formData.get("role") || "teacher") as any;
  if (!email) return;
  const passwordHash = await hashPassword(password);
  const user = await db.user.upsert({ where: { email }, update: { firstName, lastName }, create: { email, username: email, firstName, lastName, passwordHash, isActive: true } });
  await db.staffProfile.upsert({ where: { userId: user.id }, update: { schoolId: session.schoolId, role, isApproved: true }, create: { userId: user.id, schoolId: session.schoolId, role, isApproved: true } });
  redirect("/setup/staff");
}

async function resetPassword(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  if (!email || !password) return;
  await db.user.updateMany({ where: { email }, data: { passwordHash: await hashPassword(password) } });
  redirect("/setup/staff?reset=1");
}

async function toggleStaff(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const profileId = Number(formData.get("profileId"));
  const field = String(formData.get("field"));
  const profile = await db.staffProfile.findFirst({ where: { id: profileId, schoolId: session.schoolId }, include: { user: true } });
  if (!profile) return;
  if (field === "approved") await db.staffProfile.update({ where: { id: profileId }, data: { isApproved: !profile.isApproved } });
  if (field === "active") await db.user.update({ where: { id: profile.userId }, data: { isActive: !profile.user.isActive } });
  redirect("/setup/staff");
}

export default async function StaffPage({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  const session = await getSession();
  const { reset } = await searchParams;
  let staff: any[] = []; let error = "";
  try { if (session) staff = await db.staffProfile.findMany({ where: { schoolId: session.schoolId }, include: { user: true }, orderBy: { user: { firstName: "asc" } } }); } catch (e: any) { error = e.message; }
  return (
    <div className="max-w-6xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Staff</h1>
      {reset && <div className="mt-4 rounded-xl border border-success/20 bg-success/10 p-4 text-sm text-success">Password reset.</div>}
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <form action={addStaff} className="mt-6 grid gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:grid-cols-5">
        <input name="firstName" placeholder="First name" className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm" />
        <input name="lastName" placeholder="Last name" className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm" />
        <input name="email" type="email" placeholder="Email" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm" />
        <select name="role" className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="teacher">Teacher</option><option value="admin">Admin</option></select>
        <input name="password" placeholder="Password" defaultValue="Vindex@1234" className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm" />
        <button className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white sm:col-span-5">Add / update staff</button>
      </form>
      <form action={resetPassword} className="mt-4 grid gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:grid-cols-3">
        <input name="email" type="email" placeholder="Staff email" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm" />
        <input name="password" type="password" placeholder="New password" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm" />
        <button className="h-10 rounded-xl border border-border bg-bg/40 px-4 text-sm font-semibold hover:bg-surface-alt">Reset password</button>
      </form>
      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"><table className="w-full text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr></thead><tbody>{staff.map(s=><tr key={s.id} className="border-t border-border"><td className="px-4 py-3 font-medium">{s.user.firstName} {s.user.lastName}</td><td className="px-4 py-3 text-muted">{s.user.email}</td><td className="px-4 py-3 text-muted capitalize">{s.role}</td><td className="px-4 py-3 text-muted">{s.isApproved ? "Approved" : "Pending"} · {s.user.isActive ? "Active" : "Disabled"}</td><td className="px-4 py-3"><div className="flex gap-2"><form action={toggleStaff}><input type="hidden" name="profileId" value={s.id} /><input type="hidden" name="field" value="approved" /><button className="text-primary hover:underline text-xs">{s.isApproved ? "Unapprove" : "Approve"}</button></form><form action={toggleStaff}><input type="hidden" name="profileId" value={s.id} /><input type="hidden" name="field" value="active" /><button className="text-primary hover:underline text-xs">{s.user.isActive ? "Disable" : "Enable"}</button></form></div></td></tr>)}{!staff.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">No staff found.</td></tr>}</tbody></table></div>
    </div>
  );
}
