import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const metadata = { title: "Exam" };

export default async function ExamDetailPage({ params }: { params: Promise<{ examId: string }> }) {
  const { examId } = await params;
  const id = Number(examId);
  const session = await getSession();
  if (!session || !Number.isFinite(id)) notFound();
  let exam: any = null; let classes: any[] = []; let error = "";
  try {
    exam = await db.exam.findFirst({
      where: { id, schoolId: session.schoolId },
      include: { term: { include: { academicYear: true } }, papers: { include: { learningArea: true }, orderBy: [{ learningArea: { name: "asc" } }] } },
    });
    if (exam) {
      classes = await db.classGroup.findMany({ where: { schoolId: session.schoolId, academicYearId: exam.term.academicYearId }, orderBy: [{ grade: "asc" }, { stream: "asc" }] });
    }
  } catch (e: any) { error = e.message; }
  if (!exam && !error) notFound();

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Exam</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">{exam?.name || "Exam"}</h1>
          <p className="mt-2 text-muted">{exam ? `T${exam.term.number} ${exam.term.academicYear.year} · ${exam.kind} · ${exam.isLocked ? "Locked" : "Open"}` : ""}</p>
        </div>
        {exam && <Link href={`/exams/${exam.id}/analysis`} className="inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white">View analysis</Link>}
      </div>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">Database error: {error}</div>}
      {exam && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Papers / Learning Areas</h2>
            <div className="mt-4 space-y-2">
              {exam.papers.map((p: any) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm">
                  <div><div className="font-medium">{p.learningArea.name}</div><div className="text-muted">{p.learningArea.code} · Grade {p.grade} · Max {String(p.maxScore)}</div></div>
                </div>
              ))}
              {!exam.papers.length && <p className="text-sm text-muted">No papers configured for this exam.</p>}
            </div>
          </section>
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Classes</h2>
            <p className="mt-1 text-sm text-muted">Open mark entry or class sheet for a class.</p>
            <div className="mt-4 space-y-2">
              {classes.map((c: any) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm">
                  <div className="font-medium">Grade {c.grade} {c.stream}</div>
                  <div className="flex gap-2">
                    <Link href={`/exams/${exam.id}/sheet/${c.id}`} className="text-primary hover:underline">Sheet</Link>
                    <Link href={`/exams/${exam.id}/analysis`} className="text-primary hover:underline">Analysis</Link>
                  </div>
                </div>
              ))}
              {!classes.length && <p className="text-sm text-muted">No classes found for this academic year.</p>}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
