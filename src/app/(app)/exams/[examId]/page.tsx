import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const metadata = { title: "Exam" };

async function addPaper(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const examId = Number(formData.get("examId"));
  const learningAreaId = Number(formData.get("learningAreaId"));
  const grade = Number(formData.get("grade"));
  const maxScore = Number(formData.get("maxScore") || 100);
  if (!examId || !learningAreaId || !grade) return;
  await db.examPaper.upsert({
    where: { examId_learningAreaId_grade: { examId, learningAreaId, grade } },
    update: { maxScore },
    create: { examId, learningAreaId, grade, maxScore },
  });
  redirect(`/exams/${examId}`);
}

async function toggleLock(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const examId = Number(formData.get("examId"));
  const exam = await db.exam.findFirst({ where: { id: examId, schoolId: session.schoolId } });
  if (!exam) return;
  await db.exam.update({ where: { id: examId }, data: { isLocked: !exam.isLocked } });
  redirect(`/exams/${examId}`);
}

async function toggleRelease(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const examId = Number(formData.get("examId"));
  const classGroupId = Number(formData.get("classGroupId"));
  const existing = await db.resultRelease.findUnique({ where: { examId_classGroupId: { examId, classGroupId } } });
  if (existing) await db.resultRelease.delete({ where: { id: existing.id } });
  else await db.resultRelease.create({ data: { examId, classGroupId, releasedById: session.id } });
  redirect(`/exams/${examId}`);
}

async function updatePaper(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const examId = Number(formData.get("examId"));
  const paperId = Number(formData.get("paperId"));
  const maxScore = Number(formData.get("maxScore") || 100);
  await db.examPaper.updateMany({ where: { id: paperId, exam: { id: examId, schoolId: session.schoolId } }, data: { maxScore } });
  redirect(`/exams/${examId}`);
}

async function deletePaper(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const examId = Number(formData.get("examId"));
  const paperId = Number(formData.get("paperId"));
  await db.examPaper.deleteMany({ where: { id: paperId, exam: { id: examId, schoolId: session.schoolId } } });
  redirect(`/exams/${examId}`);
}

async function deleteExam(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const examId = Number(formData.get("examId"));
  await db.exam.deleteMany({ where: { id: examId, schoolId: session.schoolId } });
  redirect("/exams");
}

export default async function ExamDetailPage({ params }: { params: Promise<{ examId: string }> }) {
  const { examId } = await params;
  const id = Number(examId);
  const session = await getSession();
  if (!session || !Number.isFinite(id)) notFound();
  let exam: any = null; let classes: any[] = []; let areas: any[] = []; let releases: any[] = []; let teacherAssignments: any[] = []; let error = "";
  try {
    exam = await db.exam.findFirst({
      where: { id, schoolId: session.schoolId },
      include: { term: { include: { academicYear: true } }, papers: { include: { learningArea: true }, orderBy: [{ learningArea: { name: "asc" } }] } },
    });
    if (exam) {
      const promises: any[] = [
        db.classGroup.findMany({ where: { schoolId: session.schoolId, academicYearId: exam.term.academicYearId }, orderBy: [{ grade: "asc" }, { stream: "asc" }] }),
        db.learningArea.findMany({ where: { schoolId: session.schoolId }, orderBy: { name: "asc" } }),
        db.resultRelease.findMany({ where: { examId: id } }),
      ];
      if (session.role === "teacher") {
        promises.push(db.teachingAssignment.findMany({ where: { teacherId: session.id, schoolId: session.schoolId } }));
      }
      const results = await Promise.all(promises);
      classes = results[0]; areas = results[1]; releases = results[2];
      if (session.role === "teacher") teacherAssignments = results[3] || [];
    }
  } catch (e: any) { error = e.message; }
  const isAdmin = session.role === "admin";
  const assignedSet = new Set(teacherAssignments.map((a: any) => `${a.classGroupId}:${a.learningAreaId}`));
  if (!exam && !error) notFound();

  const grades = [...new Set(classes.map((c: any) => c.grade))].sort((a,b)=>a-b);
  const releasedSet = new Set(releases.map((r: any) => r.classGroupId));

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Exam</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">{exam?.name || "Exam"}</h1>
          <p className="mt-2 text-muted">{exam ? `T${exam.term.number} ${exam.term.academicYear.year} · ${exam.kind} · ${exam.isLocked ? "Locked" : "Open"}` : ""}</p>
        </div>
        {exam && <div className="flex flex-wrap gap-2">{isAdmin && (<><form action={toggleLock}><input type="hidden" name="examId" value={exam.id} /><button className="h-11 rounded-xl border border-border bg-surface px-4 text-sm font-semibold hover:bg-surface-alt">{exam.isLocked ? "Unlock" : "Lock"}</button></form><Link href={`/exams/${exam.id}/analysis`} className="inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white">View analysis</Link><Link href={`/exams/${exam.id}/edit`} className="inline-flex h-11 items-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold hover:bg-surface-alt">Edit</Link><form action={deleteExam}><input type="hidden" name="examId" value={exam.id} /><button className="h-11 rounded-xl border border-danger/30 text-danger px-4 text-sm font-semibold hover:bg-danger/10">Delete exam</button></form></>)}{!isAdmin && <Link href={`/exams/${exam.id}/analysis`} className="inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white">View analysis</Link>}</div>}
      </div>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">Database error: {error}</div>}
      {exam && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {isAdmin && (
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Papers / Learning Areas</h2>
            <div className="mt-4 space-y-2">
              {exam.papers.map((p: any) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm">
                  <div><div className="font-medium">{p.learningArea.name}</div><div className="text-muted">{p.learningArea.code} · Grade {p.grade}</div></div>
                  <div className="flex items-center gap-2">
                    <form action={updatePaper} className="flex items-center gap-2"><input type="hidden" name="examId" value={exam.id} /><input type="hidden" name="paperId" value={p.id} /><input name="maxScore" type="number" defaultValue={String(p.maxScore)} className="h-9 w-20 rounded-lg border border-border bg-bg/40 px-2 text-sm" /><button className="text-xs text-primary hover:underline">Save</button></form>
                    <form action={deletePaper}><input type="hidden" name="examId" value={exam.id} /><input type="hidden" name="paperId" value={p.id} /><button className="text-xs text-danger hover:underline">Delete</button></form>
                  </div>
                </div>
              ))}
              {!exam.papers.length && <p className="text-sm text-muted">No papers configured for this exam.</p>}
            </div>
            <form action={addPaper} className="mt-5 grid gap-3 border-t border-border pt-4 sm:grid-cols-4">
              <input type="hidden" name="examId" value={exam.id} />
              <select name="learningAreaId" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm sm:col-span-2"><option value="">Learning area</option>{areas.map((a:any)=><option key={a.id} value={a.id}>{a.name}</option>)}</select>
              <select name="grade" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Grade</option>{grades.map(g=><option key={g} value={g}>Grade {g}</option>)}</select>
              <div className="flex gap-2"><input name="maxScore" type="number" defaultValue={100} className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /><button className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white">Add</button></div>
            </form>
          </section>
          )}
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Classes & Mark Entry</h2>
            <p className="mt-1 text-sm text-muted">{isAdmin ? "Open class sheet or enter marks by learning area." : "Enter marks only for your assigned learning areas."}</p>
            {!isAdmin && teacherAssignments.length === 0 && <p className="mt-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">You have no teaching assignments yet. Ask an admin to assign you to classes and learning areas in Setup → Assignments.</p>}
            <div className="mt-4 space-y-3">
              {(() => {
                const byGrade = new Map<number, any[]>();
                for (const c of classes) {
                  const g = Number(c.grade);
                  if (!byGrade.has(g)) byGrade.set(g, []);
                  byGrade.get(g)!.push(c);
                }
                const grades = [...byGrade.keys()].sort((a,b)=>a-b);
                return grades.map(g => (
                  <details key={g} className="rounded-xl border border-border bg-bg/20">
                    <summary className="cursor-pointer px-4 py-3 font-medium hover:bg-surface-alt rounded-xl">Grade {g} ({byGrade.get(g)!.length} class{byGrade.get(g)!.length !== 1 ? "es" : ""})</summary>
                    <div className="px-4 pb-3 space-y-2">
                      {byGrade.get(g)!.map((c: any) => (
                        <div key={c.id} className="rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm">
                          <div className="flex items-center justify-between gap-3">
                            <div className="font-medium">Grade {c.grade} {c.stream} {releasedSet.has(c.id) && <span className="ml-2 rounded-full bg-success/15 px-2 py-0.5 text-[11px] text-success">Released</span>}</div>
                            {isAdmin && <div className="flex flex-wrap items-center gap-3"><Link href={`/exams/${exam.id}/sheet/${c.id}`} className="text-primary hover:underline">Sheet</Link><Link href={`/exams/${exam.id}/comments/${c.id}`} className="text-primary hover:underline">Comments</Link><Link href={`/exams/${exam.id}/reports/${c.id}`} className="text-primary hover:underline">Reports</Link><Link href={`/exams/${exam.id}/compare/${c.id}`} className="text-primary hover:underline">Compare</Link><Link href={`/exams/${exam.id}/send/${c.id}`} className="text-primary hover:underline">Send</Link><form action={toggleRelease}><input type="hidden" name="examId" value={exam.id} /><input type="hidden" name="classGroupId" value={c.id} /><button className="text-primary hover:underline">{releasedSet.has(c.id) ? "Unrelease" : "Release"}</button></form></div>}
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {exam.papers.filter((p: any) => { if (p.grade !== c.grade) return false; if (!isAdmin) return assignedSet.has(`${c.id}:${p.learningAreaId}`); return true; }).map((p: any) => (
                              <Link key={p.id} href={`/exams/${exam.id}/enter/${c.id}/${p.learningAreaId}`} className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-surface-alt">Enter: {p.learningArea.code}</Link>
                            ))}
                            {exam.papers.filter((p: any) => p.grade === c.grade && (isAdmin || assignedSet.has(`${c.id}:${p.learningAreaId}`))).length === 0 && <span className="text-xs text-muted">{isAdmin ? "No papers for this grade yet." : "No assigned learning areas for this class."}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </details>
                ));
              })()}
              {!classes.length && <p className="text-sm text-muted">No classes found for this academic year.</p>}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
