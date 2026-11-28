import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { hashPassword } from "@/lib/auth";

export const metadata = { title: "Add Guardian" };

async function createGuardian(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session) redirect("/login");
  const name = String(formData.get("name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "").trim();
  if (!name || !phone) return;
  const passwordHash = password ? await hashPassword(password) : "";
  await db.guardian.upsert({
    where: { schoolId_phone: { schoolId: session.schoolId, phone } },
    update: { name, email, ...(passwordHash ? { passwordHash, mustSetPassword: false } : {}) },
    create: { schoolId: session.schoolId, name, phone, email, passwordHash, mustSetPassword: !passwordHash },
  });
  redirect("/guardians");
}

export default function NewGuardianPage() {
  return (
    <div className="max-w-2xl"><p className="text-sm font-semibold uppercase tracking-wider text-primary">Guardians</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Add guardian</h1>
      <form action={createGuardian} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <div><label className="mb-1.5 block text-sm font-medium">Name</label><input name="name" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Phone</label><input name="phone" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Email</label><input name="email" type="email" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Portal password (optional)</label><input name="password" type="password" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Save guardian</button>
      </form>
    </div>
  );
}
