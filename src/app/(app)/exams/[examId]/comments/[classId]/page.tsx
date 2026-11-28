import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const metadata = { title: "Report Comments" };

async function saveComments(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session) redirect("/login");
  if (!["admin", "teacher"].includes(session.role)) redirect("/dashboard");
  const examId = Number(formData.get("examId"));
  const classId = Number(formData.get("classId"));
  const exam = await db.exam.findFirst({ where: { id: examId, schoolId: session.schoolId } });
  const cls = await db.classGroup.findFirst({ where: { id: classId, schoolId: session.schoolId } });
  if (!exam || !cls) redirect(`/exams/${examId}/comments/${classId}?error=notfound`);
  const learnerIds = formData.getAll("learnerId").map(Number).filter(Number.isFinite);
  for (const learnerId of learnerIds) {
    const teacherComment = String(formData.get(`teacher_${learnerId}`) || "").trim().slice(0, 1000);
    const principalComment = String(formData.get(`principal_${learnerId}`) || "").trim().slice(0, 1000);
    await db.reportComment.upsert({
      where: { examId_learnerId: { examId, learnerId } },
      update: { teacherComment, principalComment },
      create: { examId, learnerId, teacherComment, principalComment },
    });
  }
  redirect(`/exams/${examId}/comments/${classId}?saved=1`);
}

export default async function CommentsPage({ params, searchParams }: { params: Promise<{ examId: string; classId: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { examId, classId } = await params;
  const { saved } = await searchParams;
  const session = await getSession();
  const eId = Number(examId), cId = Number(classId);
  if (!session) notFound();
  let exam: any, cls: any, learners: any[] = [], comments: any[] = [], error = "";
  try {
    [exam, cls] = await Promise.all([
      db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId } }),
      db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } }),
    ]);
    if (!exam || !cls) notFound();
    learners = cls.enrolments.map((e: any) => e.learner).sort((a:any,b:any)=>`${a.surname} ${a.firstName}`.localeCompare(`${b.surname} ${b.firstName}`));
    comments = await db.reportComment.findMany({ where: { examId: eId, learnerId: { in: learners.map((l:any)=>l.id) } } });
  } catch (e: any) { error = e.message; }
  const map = new Map(comments.map((c:any)=>[c.learnerId,c]));
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Comments</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{exam?.name} — Grade {cls?.grade} {cls?.stream}</h1>
      {saved && <div className="mt-4 rounded-xl border border-success/20 bg-success/10 p-4 text-sm text-success">Comments saved.</div>}
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <form action={saveComments} className="mt-6 space-y-4">
        <input type="hidden" name="examId" value={eId} /><input type="hidden" name="classId" value={cId} />
        {learners.map((l:any) => { const c = map.get(l.id); return (
          <div key={l.id} className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <input type="hidden" name="learnerId" value={l.id} />
            <div className="font-medium">{[l.surname,l.firstName,l.lastName].filter(Boolean).join(" ")}</div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div><label className="mb-1 block text-xs text-muted">Teacher comment</label><textarea name={`teacher_${l.id}`} defaultValue={c?.teacherComment||""} className="w-full rounded-xl border border-border bg-bg/40 p-3 text-sm" rows={2} /></div>
              <div><label className="mb-1 block text-xs text-muted">Principal comment</label><textarea name={`principal_${l.id}`} defaultValue={c?.principalComment||""} className="w-full rounded-xl border border-border bg-bg/40 p-3 text-sm" rows={2} /></div>
            </div>
          </div>
        ); })}
        {!learners.length && <div className="rounded-2xl border border-border bg-surface p-8 text-center text-muted">No learners.</div>}
        {learners.length > 0 && <button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Save comments</button>}
      </form>
    </div>
  );
}
