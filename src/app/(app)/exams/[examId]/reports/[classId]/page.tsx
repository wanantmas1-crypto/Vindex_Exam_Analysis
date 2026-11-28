import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { gradeScore, DEFAULT_BANDS } from "@/lib/cbe/grading";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Bulk Report Cards" };

export default async function BulkReportsPage({ params }: { params: Promise<{ examId: string; classId: string }> }) {
  const { examId, classId } = await params;
  const session = await getSession();
  const eId = Number(examId), cId = Number(classId);
  if (!session) notFound();
  let exam: any, cls: any, school: any, learners: any[] = [], papers: any[] = [], scores: any[] = [], comments: any[] = [], error = "";
  try {
    [exam, cls, school] = await Promise.all([
      db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId }, include: { term: { include: { academicYear: true } } } }),
      db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } }),
      db.school.findUnique({ where: { id: session.schoolId } }),
    ]);
    if (!exam || !cls) notFound();
    learners = cls.enrolments.map((e:any)=>e.learner).sort((a:any,b:any)=>`${a.surname} ${a.firstName}`.localeCompare(`${b.surname} ${b.firstName}`));
    papers = await db.examPaper.findMany({ where: { examId: eId, grade: cls.grade }, include: { learningArea: true }, orderBy: { learningArea: { name: "asc" } } });
    const learnerIds = learners.map((l:any)=>l.id);
    const paperIds = papers.map(p=>p.id);
    [scores, comments] = await Promise.all([
      paperIds.length && learnerIds.length ? db.score.findMany({ where: { paperId: { in: paperIds }, learnerId: { in: learnerIds } } }) : Promise.resolve([]),
      learnerIds.length ? db.reportComment.findMany({ where: { examId: eId, learnerId: { in: learnerIds } } }) : Promise.resolve([]),
    ]);
  } catch (e: any) { error = e.message; }
  const commentMap = new Map(comments.map((c:any)=>[c.learnerId,c]));

  return (
    <div>
      <div className="mb-4 flex items-center justify-between print:hidden"><div><p className="text-sm font-semibold uppercase tracking-wider text-primary">Bulk Reports</p><h1 className="text-2xl font-bold">{exam?.name} — Grade {cls?.grade} {cls?.stream}</h1></div><div className="flex gap-2"><a href={`/api/exams/${eId}/report-pdf/${cId}`} className="h-10 inline-flex items-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold hover:bg-surface-alt">Download PDF</a><PrintButton /></div></div>
      {error && <div className="mb-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm print:hidden">{error}</div>}
      {learners.map((learner:any) => {
        const lScores = scores.filter((s:any)=>s.learnerId===learner.id);
        const sm = new Map(lScores.map((s:any)=>[s.paperId,s]));
        const rows = papers.map(p => { const s:any = sm.get(p.id); const g = s && s.status !== "absent" && s.rawScore != null ? gradeScore(Number(s.rawScore), Number(p.maxScore), DEFAULT_BANDS) : null; return { area:p.learningArea.name, raw:s?.status==="absent"?"AB":s?.rawScore==null?"—":String(s.rawScore), max:String(p.maxScore), pct:g?`${g.roundedPct}%`:"—", grade:g?.code||(s?.status==="absent"?"AB":"—"), desc:g?.band.descriptor||"—", points:g?.points??0 }; });
        const totalPoints = rows.reduce((a,r)=>a+r.points,0);
        const c = commentMap.get(learner.id);
        return (
          <div key={learner.id} className="mb-6 rounded-2xl border border-border bg-white p-8 shadow-sm print:shadow-none print:border print:break-after-page">
            <div className="text-center border-b border-border pb-3"><div className="text-xl font-bold text-[#315a65]">{school?.name}</div><div className="text-sm text-muted">{exam?.name} · T{exam?.term?.number} {exam?.term?.academicYear?.year} · G{cls?.grade}{cls?.stream}</div><div className="font-semibold mt-1">{[learner.surname,learner.firstName,learner.lastName].filter(Boolean).join(" ")} ({learner.admissionNo})</div></div>
            <table className="mt-4 w-full text-sm border-collapse"><thead><tr className="bg-[#f4f7f8]"><th className="border border-border px-2 py-1 text-left">Area</th><th className="border border-border px-2 py-1">Raw</th><th className="border border-border px-2 py-1">%</th><th className="border border-border px-2 py-1">Grade</th><th className="border border-border px-2 py-1">Descriptor</th></tr></thead><tbody>{rows.map(r=><tr key={r.area}><td className="border border-border px-2 py-1">{r.area}</td><td className="border border-border px-2 py-1 text-center">{r.raw}/{r.max}</td><td className="border border-border px-2 py-1 text-center">{r.pct}</td><td className="border border-border px-2 py-1 text-center">{r.grade}</td><td className="border border-border px-2 py-1">{r.desc}</td></tr>)}</tbody></table>
            <div className="mt-2 text-sm"><strong>Total Points:</strong> {totalPoints}</div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 text-sm"><div className="border border-border rounded p-2"><div className="text-muted text-xs">Teacher Comment</div><div>{c?.teacherComment||"—"}</div></div><div className="border border-border rounded p-2"><div className="text-muted text-xs">Principal Comment</div><div>{c?.principalComment||"—"}</div></div></div>
          </div>
        );
      })}
      {!learners.length && <div className="rounded-2xl border border-border bg-surface p-8 text-center text-muted">No learners.</div>}
    </div>
  );
}
