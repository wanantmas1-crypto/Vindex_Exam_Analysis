import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { gradeScore, DEFAULT_BANDS } from "@/lib/cbe/grading";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Report Card" };

export default async function ReportCardPage({ params }: { params: Promise<{ examId: string; classId: string; learnerId: string }> }) {
  const { examId, classId, learnerId } = await params;
  const session = await getSession();
  const eId = Number(examId), cId = Number(classId), lId = Number(learnerId);
  if (!session) notFound();
  let exam: any, cls: any, learner: any, school: any, papers: any[] = [], scores: any[] = [], comment: any = null, error = "";
  try {
    [exam, cls, learner, school] = await Promise.all([
      db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId }, include: { term: { include: { academicYear: true } } } }),
      db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId } }),
      db.learner.findFirst({ where: { id: lId, schoolId: session.schoolId } }),
      db.school.findUnique({ where: { id: session.schoolId } }),
    ]);
    if (!exam || !cls || !learner) notFound();
    papers = await db.examPaper.findMany({ where: { examId: eId, grade: cls.grade }, include: { learningArea: true }, orderBy: { learningArea: { name: "asc" } } });
    scores = await db.score.findMany({ where: { paperId: { in: papers.map(p=>p.id) }, learnerId: lId } });
    comment = await db.reportComment.findUnique({ where: { examId_learnerId: { examId: eId, learnerId: lId } } }).catch(()=>null);
  } catch (e: any) { error = e.message; }
  const scoreMap = new Map(scores.map((s:any)=>[s.paperId,s]));
  const rows = papers.map(p => {
    const s = scoreMap.get(p.id);
    const g = s && s.status !== "absent" && s.rawScore != null ? gradeScore(Number(s.rawScore), Number(p.maxScore), DEFAULT_BANDS) : null;
    return { area: p.learningArea.name, code: p.learningArea.code, raw: s?.status === "absent" ? "AB" : s?.rawScore == null ? "—" : String(s.rawScore), max: String(p.maxScore), pct: g ? `${g.roundedPct}%` : "—", grade: g?.code || (s?.status === "absent" ? "AB" : "—"), descriptor: g?.band.descriptor || "—", points: g?.points ?? 0 };
  });
  const totalPoints = rows.reduce((a,r)=>a+r.points,0);
  const maxPoints = papers.filter(p=>p.learningArea).length * 8;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-4 flex items-center justify-between print:hidden"><div className="text-sm text-muted">Report Card</div><div className="flex gap-2"><a href={`/api/exams/${eId}/report-pdf/${cId}/${lId}`} className="h-10 inline-flex items-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold hover:bg-surface-alt">Download PDF</a><PrintButton /></div></div>
      {error && <div className="mb-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm print:hidden">{error}</div>}
      <div className="rounded-2xl border border-border bg-white p-8 shadow-sm print:shadow-none print:border-0">
        <div className="text-center border-b border-border pb-4">
          <h1 className="text-2xl font-bold text-[#315a65]">{school?.name || "School"}</h1>
          <p className="text-sm text-muted">{school?.motto || ""} {school?.address ? `· ${school.address}` : ""}</p>
          <p className="mt-2 font-semibold">Learner Report Card — {exam?.name}</p>
          <p className="text-sm text-muted">Term {exam?.term?.number} {exam?.term?.academicYear?.year} · Grade {cls?.grade} {cls?.stream}</p>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div><span className="text-muted">Learner:</span> <strong>{[learner?.surname, learner?.firstName, learner?.lastName].filter(Boolean).join(" ")}</strong></div>
          <div><span className="text-muted">Admission No:</span> <strong>{learner?.admissionNo}</strong></div>
        </div>
        <table className="mt-6 w-full text-sm border-collapse"><thead><tr className="bg-[#f4f7f8]"><th className="border border-border px-3 py-2 text-left">Learning Area</th><th className="border border-border px-3 py-2">Raw</th><th className="border border-border px-3 py-2">%</th><th className="border border-border px-3 py-2">Grade</th><th className="border border-border px-3 py-2">Descriptor</th></tr></thead>
          <tbody>{rows.map(r=><tr key={r.code}><td className="border border-border px-3 py-2">{r.area}</td><td className="border border-border px-3 py-2 text-center">{r.raw}/{r.max}</td><td className="border border-border px-3 py-2 text-center">{r.pct}</td><td className="border border-border px-3 py-2 text-center font-medium">{r.grade}</td><td className="border border-border px-3 py-2">{r.descriptor}</td></tr>)}</tbody>
        </table>
        <div className="mt-4 text-sm"><strong>Total Points:</strong> {totalPoints} / {maxPoints}</div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 text-sm">
          <div className="rounded-xl border border-border p-4"><div className="font-medium text-muted">Class Teacher Comment</div><div className="mt-2 min-h-10">{comment?.teacherComment || "—"}</div></div>
          <div className="rounded-xl border border-border p-4"><div className="font-medium text-muted">Principal Comment</div><div className="mt-2 min-h-10">{comment?.principalComment || "—"}</div></div>
        </div>
      </div>
    </div>
  );
}
