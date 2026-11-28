import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { CommentsForm } from "./CommentsForm";

export const metadata = { title: "Report Comments" };

export default async function CommentsPage({ params }: { params: Promise<{ examId: string; classId: string }> }) {
  const { examId, classId } = await params;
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
  const commentMap = Object.fromEntries(comments.map((c:any)=>[c.learnerId,c]));
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Comments</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{exam?.name} — Grade {cls?.grade} {cls?.stream}</h1>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <CommentsForm examId={eId} classId={cId} learners={learners} commentMap={commentMap} />
    </div>
  );
}
