import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { EnrollForm } from "./EnrollForm";

export const metadata = { title: "Class" };

export default async function ClassDetailPage({ params }: { params: Promise<{ classId: string }> }) {
  const { classId } = await params;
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
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Enrolled learners</h2>
          <div className="mt-4 space-y-2">{cls?.enrolments?.map((e: any) => <div key={e.id} className="rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm">{[e.learner.surname, e.learner.firstName, e.learner.lastName].filter(Boolean).join(" ")} <span className="text-muted">({e.learner.admissionNo})</span></div>)}{!cls?.enrolments?.length && <p className="text-sm text-muted">No learners enrolled.</p>}</div>
        </section>
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Enroll learner</h2>
          <p className="mt-1 text-xs text-muted">Add one learner at a time, or download the enrolment template for bulk preparation.</p>
          <div className="mt-2 flex gap-2 text-xs"><a href="/api/import/templates/enrolments?format=xlsx" className="text-primary hover:underline">Enrolment XLSX template</a><a href="/api/import/templates/enrolments?format=csv" className="text-primary hover:underline">CSV template</a><a href="/enrolments/import" className="text-primary hover:underline">Bulk import</a></div>
          <EnrollForm classGroupId={cls?.id} learners={available} />
        </section>
      </div>
    </div>
  );
}
