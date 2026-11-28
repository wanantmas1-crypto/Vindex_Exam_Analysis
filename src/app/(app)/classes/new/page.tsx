import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { assertAdmin } from "@/lib/permissions";
import { classSchema } from "@/lib/validators";

export const metadata = { title: "Add Class" };

async function createClass(formData: FormData) {
  "use server";
  const session = assertAdmin(await getSession());
  const parsed = classSchema.safeParse({ academicYearId: formData.get("academicYearId"), grade: formData.get("grade"), stream: String(formData.get("stream") || "").trim().toUpperCase() });
  if (!parsed.success) redirect("/classes/new?error=invalid");
  const { academicYearId, grade, stream } = parsed.data;
  await db.classGroup.upsert({
    where: { schoolId_academicYearId_grade_stream: { schoolId: session.schoolId, academicYearId, grade, stream } },
    update: {},
    create: { schoolId: session.schoolId, academicYearId, grade, stream },
  });
  redirect("/classes");
}

export default async function NewClassPage() {
  const session = await getSession();
  let years: any[] = [];
  try { if (session) years = await db.academicYear.findMany({ where: { schoolId: session.schoolId }, orderBy: { year: "desc" } }); } catch {}
  return (
    <div className="max-w-2xl"><p className="text-sm font-semibold uppercase tracking-wider text-primary">Classes</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Add class</h1>
      <form action={createClass} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <div><label className="mb-1.5 block text-sm font-medium">Academic year</label><select name="academicYearId" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Select year</option>{years.map(y=><option key={y.id} value={y.id}>{y.year}</option>)}</select></div>
        <div className="grid gap-4 sm:grid-cols-2"><div><label className="mb-1.5 block text-sm font-medium">Grade</label><input name="grade" type="number" min={1} max={12} required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div><div><label className="mb-1.5 block text-sm font-medium">Stream</label><input name="stream" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" placeholder="e.g. A" /></div></div>
        <button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Save class</button>
      </form>
    </div>
  );
}
