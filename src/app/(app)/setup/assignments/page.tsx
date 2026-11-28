import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "Teaching Assignments" };

async function addAssignment(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const teacherId = Number(formData.get("teacherId"));
  const classGroupId = Number(formData.get("classGroupId"));
  const learningAreaId = Number(formData.get("learningAreaId"));
  if (!teacherId || !classGroupId || !learningAreaId) return;
  await db.teachingAssignment.upsert({
    where: { classGroupId_learningAreaId: { classGroupId, learningAreaId } },
    update: { teacherId, schoolId: session.schoolId },
    create: { schoolId: session.schoolId, teacherId, classGroupId, learningAreaId },
  });
  redirect("/setup/assignments");
}

export default async function AssignmentsPage() {
  const session = await getSession();
  let assignments: any[] = [], teachers: any[] = [], classes: any[] = [], areas: any[] = [], error = "";
  try {
    if (session) {
      [assignments, teachers, classes, areas] = await Promise.all([
        db.teachingAssignment.findMany({ where: { schoolId: session.schoolId }, include: { teacher: true, classGroup: { include: { academicYear: true } }, learningArea: true }, orderBy: [{ classGroup: { grade: "asc" } }] }),
        db.user.findMany({ where: { profile: { schoolId: session.schoolId } }, orderBy: { firstName: "asc" } }),
        db.classGroup.findMany({ where: { schoolId: session.schoolId }, include: { academicYear: true }, orderBy: [{ grade: "asc" }, { stream: "asc" }] }),
        db.learningArea.findMany({ where: { schoolId: session.schoolId }, orderBy: { name: "asc" } }),
      ]);
    }
  } catch (e: any) { error = e.message; }
  return (
    <div className="max-w-6xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Teaching Assignments</h1>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <form action={addAssignment} className="mt-6 grid gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:grid-cols-4">
        <select name="teacherId" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Teacher</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.firstName} {t.lastName} ({t.email})</option>)}</select>
        <select name="classGroupId" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Class</option>{classes.map(c=><option key={c.id} value={c.id}>G{c.grade}{c.stream} {c.academicYear?.year}</option>)}</select>
        <select name="learningAreaId" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Learning area</option>{areas.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>
        <button className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white">Assign</button>
      </form>
      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"><table className="w-full text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-4 py-3">Teacher</th><th className="px-4 py-3">Class</th><th className="px-4 py-3">Learning Area</th></tr></thead><tbody>{assignments.map(a=><tr key={a.id} className="border-t border-border"><td className="px-4 py-3">{a.teacher.firstName} {a.teacher.lastName}</td><td className="px-4 py-3 text-muted">G{a.classGroup.grade}{a.classGroup.stream}</td><td className="px-4 py-3 text-muted">{a.learningArea.name}</td></tr>)}{!assignments.length && <tr><td colSpan={3} className="px-4 py-8 text-center text-muted">No assignments yet.</td></tr>}</tbody></table></div>
    </div>
  );
}
