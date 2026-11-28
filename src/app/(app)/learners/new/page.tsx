import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { assertAdmin } from "@/lib/permissions";
import { learnerImportRowSchema } from "@/lib/validators";

export const metadata = { title: "Add Learner" };

async function createLearner(formData: FormData) {
  "use server";
  const session = assertAdmin(await getSession());
  const genderRaw = String(formData.get("gender") || "").trim().toUpperCase();
  const parsed = learnerImportRowSchema.safeParse({
    admissionNo: String(formData.get("admissionNo") || "").trim(),
    firstName: String(formData.get("firstName") || "").trim(),
    surname: String(formData.get("surname") || "").trim(),
    lastName: String(formData.get("lastName") || "").trim(),
    gender: genderRaw === "M" || genderRaw === "F" ? genderRaw : null,
  });
  if (!parsed.success) redirect("/learners/new?error=invalid");
  const { admissionNo, firstName, surname, lastName, gender } = parsed.data;
  await db.learner.upsert({
    where: { schoolId_admissionNo: { schoolId: session.schoolId, admissionNo } },
    update: { firstName, surname: surname || "", lastName: lastName || "", gender: gender as any },
    create: { schoolId: session.schoolId, admissionNo, firstName, surname: surname || "", lastName: lastName || "", gender: gender as any },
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
