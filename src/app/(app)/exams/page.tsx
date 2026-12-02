import Link from "next/link";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ButtonLink } from "@/components/ui/button";
import { Plus } from "lucide-react";

export const metadata = { title: "Exams" };
export const instant = false;

export default async function ExamsPage() {
  const session = await getSession();
  let exams: any[] = [];
  let error = "";
  try {
    if (session) {
      if (session.role === "teacher") {
        const assignments = await db.teachingAssignment.findMany({ where: { teacherId: session.id, schoolId: session.schoolId }, select: { learningAreaId: true } });
        const areaIds = [...new Set(assignments.map((a: any) => a.learningAreaId))];
        if (areaIds.length > 0) {
          exams = await db.exam.findMany({
            where: { schoolId: session.schoolId, papers: { some: { learningAreaId: { in: areaIds } } } },
            include: { term: { include: { academicYear: true } }, _count: { select: { papers: true } } },
            orderBy: [{ createdAt: "desc" }],
            take: 100,
          });
        } else {
          exams = [];
        }
      } else {
        exams = await db.exam.findMany({
          where: { schoolId: session.schoolId },
          include: { term: { include: { academicYear: true } }, _count: { select: { papers: true } } },
          orderBy: [{ createdAt: "desc" }],
          take: 100,
        });
      }
    }
  } catch (e: any) { error = e.message; }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Exams</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Exams</h1>
          <p className="mt-2 text-muted">{session?.role === "admin" ? "Create exams, enter marks, review submissions, and analyze results." : "View exams assigned to you and enter marks for your learning areas."}</p>
        </div>
        {session?.role === "admin" && (
          <ButtonLink href="/exams/new"><Plus className="h-4 w-4" />New exam</ButtonLink>
        )}
      </div>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">Database error: {error}</div>}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="bg-bg/60 text-left text-muted"><tr><th className="px-4 py-3 font-medium">Exam</th><th className="px-4 py-3 font-medium">Term</th><th className="px-4 py-3 font-medium">Kind</th><th className="px-4 py-3 font-medium">Papers</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium"></th></tr></thead>
          <tbody>
            {exams.map((exam) => (
              <tr key={exam.id} className="border-t border-border">
                <td className="px-4 py-3 font-medium">{exam.name}</td>
                <td className="px-4 py-3 text-muted">T{exam.term?.number} {exam.term?.academicYear?.year}</td>
                <td className="px-4 py-3 text-muted capitalize">{exam.kind}</td>
                <td className="px-4 py-3 text-muted">{exam._count.papers}</td>
                <td className="px-4 py-3">{exam.isLocked ? <span className="rounded-full bg-warning/15 px-2 py-1 text-xs font-medium text-warning">Locked</span> : <span className="rounded-full bg-success/15 px-2 py-1 text-xs font-medium text-success">Open</span>}</td>
                <td className="px-4 py-3 text-right"><Link href={`/exams/${exam.id}`} className="text-primary font-medium hover:underline">Open</Link></td>
              </tr>
            ))}
            {!exams.length && !error && <tr><td className="px-4 py-8 text-center text-muted" colSpan={6}>{session?.role === "admin" ? "No exams yet. Create your first exam to get started." : "No exams assigned to you yet."}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
