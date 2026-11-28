import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { gradeScore, DEFAULT_BANDS } from "@/lib/cbe/grading";
import { buildClassSheet } from "@/lib/cbe/sheet";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Bulk Report Cards" };

export default async function BulkReportsPage({ params }: { params: Promise<{ examId: string; classId: string }> }) {
  const { examId, classId } = await params;
  const session = await getSession();
  const eId = Number(examId), cId = Number(classId);
  if (!session) notFound();
  let exam: any, cls: any, school: any, learners: any[] = [], papers: any[] = [], scores: any[] = [], comments: any[] = [], sheet: any[] = [], error = "";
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
    const scoreMap: Record<string, number|null|undefined> = {};
    for (const s of scores) scoreMap[`${s.learnerId}:${papers.find(p=>p.id===s.paperId)?.learningArea.code}`] = s.status === "absent" ? null : s.rawScore == null ? undefined : Number(s.rawScore);
    sheet = buildClassSheet({ learners: learners.map((l:any)=>({id:l.id,admissionNo:l.admissionNo,name:[l.surname,l.firstName,l.lastName].filter(Boolean).join(" ")})), papers: papers.map(p=>({code:p.learningArea.code,maxScore:Number(p.maxScore),countsForTotal:p.learningArea.countsForTotal,weight:Number(p.weight)})), scores: scoreMap, bands: DEFAULT_BANDS, withRank: true, useWeights: exam.useWeights });
  } catch (e: any) { error = e.message; }
  const commentMap = new Map(comments.map((c:any)=>[c.learnerId,c]));
  const rankMap = new Map(sheet.map((r:any)=>[r.learner.id,r]));
  const rankedCount = sheet.filter((r:any)=>r.complete).length;
  const counted = papers.filter(p=>p.learningArea.countsForTotal).length;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between print:hidden"><div><p className="text-sm font-semibold uppercase tracking-wider text-primary">Bulk Reports</p><h1 className="text-2xl font-bold">{exam?.name} — Grade {cls?.grade} {cls?.stream}</h1></div><div className="flex gap-2"><a href={`/api/exams/${eId}/report-pdf/${cId}`} className="h-10 inline-flex items-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold hover:bg-surface-alt">Download PDF</a><PrintButton /></div></div>
      {error && <div className="mb-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm print:hidden">{error}</div>}
      {learners.map((learner:any) => {
        const lScores = scores.filter((s:any)=>s.learnerId===learner.id);
        const sm = new Map(lScores.map((s:any)=>[s.paperId,s]));
        const rows = papers.map(p => { const s:any = sm.get(p.id); const g = s && s.status !== "absent" && s.rawScore != null ? gradeScore(Number(s.rawScore), Number(p.maxScore), DEFAULT_BANDS) : null; return { area:p.learningArea.name, raw:s?.status==="absent"?"AB":s?.rawScore==null?"—":String(s.rawScore), max:String(p.maxScore), pct:g?`${g.roundedPct}%`:"—", grade:g?.code||(s?.status==="absent"?"AB":"—"), desc:g?.band.descriptor||"—", points:g?.points??0, countsForTotal:p.learningArea.countsForTotal }; });
        const totalPoints = rows.reduce((a,r)=>a+(r.countsForTotal?r.points:0),0);
        const graded = rows.filter(r=>r.grade!=="—" && r.grade!=="AB").length;
        const sr: any = rankMap.get(learner.id);
        const c = commentMap.get(learner.id);
        const name = [learner.surname,learner.firstName,learner.lastName].filter(Boolean).join(" ");
        return (
          <div key={learner.id} className="mb-6 rounded-2xl border-2 border-[#315a65]/20 bg-white p-8 shadow-sm print:shadow-none print:border print:border-gray-300 print:break-after-page">
            <div className="text-center border-b-2 border-[#315a65] pb-3">
              {school?.logoUrl && <img src={school.logoUrl} alt="Logo" className="mx-auto mb-2 h-14 w-14 object-contain" />}
              <div className="text-xl font-bold text-[#315a65]">{school?.name}</div>
              <div className="text-xs text-muted">{[school?.address, school?.motto ? `"${school.motto}"` : null].filter(Boolean).join(" · ")}</div>
              <div className="mt-2 inline-block rounded bg-[#eaf1f7] px-4 py-1 text-sm font-bold text-[#17324d] border border-[#315a65]/20">LEARNER PROGRESS REPORT — {exam?.name}</div>
              <div className="text-sm text-muted mt-1">T{exam?.term?.number} {exam?.term?.academicYear?.year} · G{cls?.grade}{cls?.stream}</div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm border border-border rounded p-3 bg-[#fafcfd]">
              <div><span className="text-muted">Learner:</span> <strong>{name}</strong></div><div><span className="text-muted">Admission:</span> <strong>{learner.admissionNo}</strong></div>
            </div>
            <table className="mt-4 w-full text-sm border-collapse"><thead><tr className="bg-[#eaf1f7] text-[#17324d]"><th className="border border-border px-2 py-1 text-left">Area</th><th className="border border-border px-2 py-1">%</th><th className="border border-border px-2 py-1">Grade</th><th className="border border-border px-2 py-1">Pts</th><th className="border border-border px-2 py-1">Descriptor</th></tr></thead><tbody>{rows.map(r=><tr key={r.area}><td className="border border-border px-2 py-1">{r.area}{!r.countsForTotal?" *":""}</td><td className="border border-border px-2 py-1 text-center">{r.pct}</td><td className="border border-border px-2 py-1 text-center font-medium">{r.grade}</td><td className="border border-border px-2 py-1 text-center">{r.points}</td><td className="border border-border px-2 py-1">{r.desc}</td></tr>)}</tbody></table>
            <div className="mt-3 flex justify-between gap-2 rounded border border-border bg-[#fafcfd] px-3 py-2 text-sm"><div><strong className="text-[#315a65]">Total: {totalPoints}/{counted*8}</strong> <span className="text-muted">({graded}/{counted} marked)</span></div><div>Position: {sr?.rank ?? "—"}{rankedCount ? ` of ${rankedCount}` : ""}</div></div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 text-sm"><div className="border border-border rounded overflow-hidden"><div className="bg-[#eaf1f7] px-2 py-1 text-xs font-medium text-muted">Class teacher's comment</div><div className="p-2 min-h-[44px]">{c?.teacherComment||"—"}</div></div><div className="border border-border rounded overflow-hidden"><div className="bg-[#eaf1f7] px-2 py-1 text-xs font-medium text-muted">Principal's comment</div><div className="p-2 min-h-[44px]">{c?.principalComment||"—"}</div></div></div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 text-xs text-muted"><div>Class teacher's signature: ____________________</div><div>Principal's signature: ____________________</div></div>
            <div className="mt-3 text-[10px] text-muted border-t pt-2"><strong>Performance levels:</strong> EE1 90-100%(8) | EE2 75-89%(7) | ME1 58-74%(6) | ME2 41-57%(5) | AE1 31-40%(4) | AE2 21-30%(3) | BE1 11-20%(2) | BE2 1-10%(1)</div>
          </div>
        );
      })}
      {!learners.length && <div className="rounded-2xl border border-border bg-surface p-8 text-center text-muted">No learners.</div>}
    </div>
  );
}
