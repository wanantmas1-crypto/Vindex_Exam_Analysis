import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const metadata = { title: "Class" };

async function enrollLearner(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const classGroupId = Number(formData.get("classGroupId"));
  const learnerId = Number(formData.get("learnerId"));
  if (!classGroupId || !learnerId) redirect(`/classes/${classGroupId || ""}?error=invalid`);
  const cls = await db.classGroup.findFirst({ where: { id: classGroupId, schoolId: session.schoolId } });
  const learner = await db.learner.findFirst({ where: { id: learnerId, schoolId: session.schoolId } });
  if (!cls || !learner) redirect(`/classes/${classGroupId}?error=notfound`);
  await db.enrolment.upsert({ where: { learnerId_classGroupId: { learnerId, classGroupId } }, update: {}, create: { learnerId, classGroupId } });
  redirect(`/classes/${classGroupId}?enrolled=1`);
}

export default async function ClassDetailPage({ params, searchParams }: { params: Promise<{ classId: string }>; searchParams: Promise<{ error?: string; enrolled?: string }> }) {
  const { classId } = await params;
  const { error: qError, enrolled } = await searchParams;
  const id = Number(classId);
  const session = await getSession();
  if (!session || !Number.isFinite(id)) notFound();
  let cls: any = null; let allLearners: any[] = []; let error = "";
  try {
    cls = await db.classGroup.findFirst({ where: { id, schoolId: session.schoolId }, include: { academicYear: true, enrolments: { include: { learner: true } } } });
    if (!cls) notFound();
    allLearners = await db.learner.findMany({ where: { schoolId: session.schoolId, status: "active" }, orderBy: [{ surname: "asc" }, { firstName: "asc" }], take: 500 });
  } catch (e: any) { error = e.message; }
  const enrolledIds = new Set((cls?.enrolments || []).map((e: any) => e.learnerId));
  const available = allLearners.filter((l) => !enrolledIds.has(l.id));
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Class</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Grade {cls?.grade} {cls?.stream}</h1>
      <p className="mt-2 text-muted">{cls?.academicYear?.year} · {cls?.enrolments?.length || 0} learners enrolled</p>
      {enrolled && <div className="mt-4 rounded-xl border border-success/20 bg-success/10 p-4 text-sm text-success">Learner enrolled.</div>}
      {(error || qError) && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm text-danger">{qError === "notfound" ? "Learner or class not found." : qError === "invalid" ? "Select a valid learner." : error}</div>}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Enrolled learners</h2>
          <div className="mt-4 space-y-2">{cls?.enrolments?.map((e: any) => <div key={e.id} className="rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm">{[e.learner.surname, e.learner.firstName, e.learner.lastName].filter(Boolean).join(" ")} <span className="text-muted">({e.learner.admissionNo})</span></div>)}{!cls?.enrolments?.length && <p className="text-sm text-muted">No learners enrolled.</p>}</div>
        </section>
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Enroll learner</h2>
          <p className="mt-1 text-xs text-muted">Add one learner at a time, or download the enrolment template for bulk preparation.</p>
          <div className="mt-2 flex gap-2 text-xs"><a href="/api/import/templates/enrolments?format=xlsx" className="text-primary hover:underline">Enrolment XLSX template</a><a href="/api/import/templates/enrolments?format=csv" className="text-primary hover:underline">CSV template</a></div>
          <form action={enrollLearner} className="mt-4 space-y-3">
            <input type="hidden" name="classGroupId" value={cls?.id ?? ""} />
            <select name="learnerId" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Select learner</option>{available.map((l) => <option key={l.id} value={l.id}>{[l.surname, l.firstName, l.lastName].filter(Boolean).join(" ")} ({l.admissionNo})</option>)}</select>
            <button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Enroll</button>
          </form>
        </section>
      </div>
    </div>
  );
}
