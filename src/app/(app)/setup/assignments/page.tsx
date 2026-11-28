import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { AssignmentForm } from "./AssignmentsForm";

export const metadata = { title: "Teaching Assignments" };

export default async function AssignmentsPage() {
  const session = await getSession();
  let assignments: any[] = [], teachers: any[] = [], classes: any[] = [], areas: any[] = [], error = "";
  try {
    if (session) {
      [assignments, teachers, classes, areas] = await Promise.all([
        db.teachingAssignment.findMany({ where: { schoolId: session.schoolId }, include: { teacher: true, classGroup: { include: { academicYear: true } }, learningArea: true }, orderBy: { id: "desc" } }),
        db.staffProfile.findMany({ where: { schoolId: session.schoolId, role: { in: ["teacher","admin"] as any } }, include: { user: true }, orderBy: { user: { firstName: "asc" } } }),
        db.classGroup.findMany({ where: { schoolId: session.schoolId }, include: { academicYear: true }, orderBy: [{ grade: "asc" }, { stream: "asc" }] }),
        db.learningArea.findMany({ where: { schoolId: session.schoolId }, orderBy: { name: "asc" } }),
      ]);
    }
  } catch (e: any) { error = e.message; }
  return (
    <div className="max-w-6xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Teaching assignments</h1>
      <p className="mt-2 text-muted">Assign teachers to class + learning area for mark-entry permissions.</p>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <AssignmentForm teachers={teachers} classes={classes} areas={areas} />
      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"><table className="w-full text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-4 py-3">Teacher</th><th className="px-4 py-3">Class</th><th className="px-4 py-3">Learning Area</th></tr></thead><tbody>{assignments.map(a=><tr key={a.id} className="border-t border-border"><td className="px-4 py-3 font-medium">{a.teacher.firstName} {a.teacher.lastName}</td><td className="px-4 py-3 text-muted">G{a.classGroup.grade} {a.classGroup.stream} ({a.classGroup.academicYear.year})</td><td className="px-4 py-3 text-muted">{a.learningArea.name}</td></tr>)}{!assignments.length && <tr><td colSpan={3} className="px-4 py-8 text-center text-muted">No assignments yet.</td></tr>}</tbody></table></div>
    </div>
  );
}
