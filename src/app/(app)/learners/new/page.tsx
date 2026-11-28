import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "Add Learner" };

async function createLearner(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session) redirect("/login");
  const admissionNo = String(formData.get("admissionNo") || "").trim();
  const firstName = String(formData.get("firstName") || "").trim();
  const surname = String(formData.get("surname") || "").trim();
  const lastName = String(formData.get("lastName") || "").trim();
  const gender = String(formData.get("gender") || "") as any;
  if (!admissionNo || !firstName) return;
  await db.learner.upsert({
    where: { schoolId_admissionNo: { schoolId: session.schoolId, admissionNo } },
    update: { firstName, surname, lastName, gender: gender || null },
    create: { schoolId: session.schoolId, admissionNo, firstName, surname, lastName, gender: gender || null },
  });
  redirect("/learners");
}

export default function NewLearnerPage() {
  return (
    <div className="max-w-2xl"><p className="text-sm font-semibold uppercase tracking-wider text-primary">Learners</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Add learner</h1>
      <form action={createLearner} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <div><label className="mb-1.5 block text-sm font-medium">Admission No</label><input name="admissionNo" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Surname</label><input name="surname" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div className="grid gap-4 sm:grid-cols-2"><div><label className="mb-1.5 block text-sm font-medium">First name</label><input name="firstName" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div><div><label className="mb-1.5 block text-sm font-medium">Last name</label><input name="lastName" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div></div>
        <div><label className="mb-1.5 block text-sm font-medium">Gender</label><select name="gender" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">—</option><option value="M">M</option><option value="F">F</option></select></div>
        <button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Save learner</button>
      </form>
    </div>
  );
}
