import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { gradeScore, DEFAULT_BANDS } from "@/lib/cbe/grading";
import { buildClassSheet } from "@/lib/cbe/sheet";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Report Card" };

export default async function ReportCardPage({ params }: { params: Promise<{ examId: string; classId: string; learnerId: string }> }) {
  const { examId, classId, learnerId } = await params;
  const session = await getSession();
  const eId = Number(examId), cId = Number(classId), lId = Number(learnerId);
  if (!session) notFound();
  let exam: any, cls: any, learner: any, school: any, papers: any[] = [], scores: any[] = [], comment: any = null, myRank: any = null, rankedCount = 0, error = "";
  try {
    [exam, cls, learner, school] = await Promise.all([
      db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId }, include: { term: { include: { academicYear: true } } } }),
      db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } }),
      db.learner.findFirst({ where: { id: lId, schoolId: session.schoolId } }),
      db.school.findUnique({ where: { id: session.schoolId } }),
    ]);
    if (!exam || !cls || !learner) notFound();
    papers = await db.examPaper.findMany({ where: { examId: eId, grade: cls.grade }, include: { learningArea: true }, orderBy: { learningArea: { name: "asc" } } });
    const learnerIds = cls.enrolments.map((e:any)=>e.learnerId);
    const paperIds = papers.map(p=>p.id);
    [scores, comment] = await Promise.all([
      paperIds.length && learnerIds.length ? db.score.findMany({ where: { paperId: { in: paperIds }, learnerId: { in: learnerIds } } }) : Promise.resolve([]),
      db.reportComment.findUnique({ where: { examId_learnerId: { examId: eId, learnerId: lId } } }).catch(()=>null),
    ]);
    const scoreMap: Record<string, number|null|undefined> = {};
    for (const s of scores) scoreMap[`${s.learnerId}:${papers.find(p=>p.id===s.paperId)?.learningArea.code}`] = s.status === "absent" ? null : s.rawScore == null ? undefined : Number(s.rawScore);
    const sheetLearners = cls.enrolments.map((e:any)=>({ id:e.learner.id, admissionNo:e.learner.admissionNo, name:[e.learner.surname,e.learner.firstName,e.learner.lastName].filter(Boolean).join(" ") }));
    const sheet = buildClassSheet({ learners: sheetLearners, papers: papers.map(p=>({ code:p.learningArea.code, maxScore:Number(p.maxScore), countsForTotal:p.learningArea.countsForTotal, weight:Number(p.weight) })), scores: scoreMap, bands: DEFAULT_BANDS, withRank: true, useWeights: exam.useWeights });
    myRank = sheet.find((r:any)=>r.learner.id===lId)?.rank ?? null;
    rankedCount = sheet.filter((r:any)=>r.complete).length;
  } catch (e: any) { error = e.message; }
  const scoreMap = new Map(scores.filter((s:any)=>s.learnerId===lId).map((s:any)=>[s.paperId,s]));
  const rows = papers.map(p => {
    const s:any = scoreMap.get(p.id);
    const g = s && s.status !== "absent" && s.rawScore != null ? gradeScore(Number(s.rawScore), Number(p.maxScore), DEFAULT_BANDS) : null;
    return { area: p.learningArea.name, code: p.learningArea.code, raw: s?.status === "absent" ? "AB" : s?.rawScore == null ? "—" : String(s.rawScore), max: String(p.maxScore), pct: g ? `${g.roundedPct}%` : "—", grade: g?.code || (s?.status === "absent" ? "AB" : "—"), descriptor: g?.band.descriptor || "—", points: g?.points ?? 0, countsForTotal: p.learningArea.countsForTotal };
  });
  const counted = papers.filter(p=>p.learningArea.countsForTotal).length;
  const totalPoints = rows.reduce((a,r)=>a+(r.countsForTotal?r.points:0),0);
  const maxPoints = counted * 8;
  const graded = rows.filter(r=>r.grade!=="—" && r.grade!=="AB").length;
  const name = [learner?.surname, learner?.firstName, learner?.lastName].filter(Boolean).join(" ");

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-4 flex items-center justify-between print:hidden"><div className="text-sm text-muted">Report Card</div><div className="flex gap-2"><a href={`/api/exams/${eId}/report-pdf/${cId}/${lId}`} className="h-10 inline-flex items-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold hover:bg-surface-alt">Download PDF</a><PrintButton /></div></div>
      {error && <div className="mb-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm print:hidden">{error}</div>}
      <div className="rounded-2xl border-2 border-[#315a65]/20 bg-white p-8 shadow-sm print:shadow-none print:border print:border-gray-300">
        <div className="text-center border-b-2 border-[#315a65] pb-4">
          {school?.logoUrl && <img src={school.logoUrl} alt="Logo" className="mx-auto mb-2 h-16 w-16 object-contain" />}
          <h1 className="text-2xl font-bold text-[#315a65]">{school?.name || "School"}</h1>
          <p className="text-sm text-muted">{[school?.address, school?.motto ? `"${school.motto}"` : null].filter(Boolean).join(" · ")}</p>
          <div className="mt-3 inline-block rounded-lg bg-[#eaf1f7] px-6 py-2 border border-[#315a65]/30">
            <p className="font-bold text-[#17324d]">LEARNER PROGRESS REPORT</p>
            <p className="text-sm text-[#17324d]">{exam?.name} — Term {exam?.term?.number} {exam?.term?.academicYear?.year}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm border border-border rounded-lg p-4 bg-[#fafcfd]">
          <div><span className="text-muted font-medium">Learner:</span> <strong>{name}</strong></div>
          <div><span className="text-muted font-medium">Assessment No:</span> <strong>{learner?.admissionNo}</strong></div>
          <div><span className="text-muted font-medium">Admission No:</span> <strong>{learner?.admissionNo}</strong></div>
          <div><span className="text-muted font-medium">Class:</span> <strong>Grade {cls?.grade} {cls?.stream}</strong></div>
        </div>

        <table className="mt-5 w-full text-sm border-collapse"><thead><tr className="bg-[#eaf1f7] text-[#17324d]"><th className="border border-border px-3 py-2 text-left">Learning Area</th><th className="border border-border px-3 py-2">Score %</th><th className="border border-border px-3 py-2">Level</th><th className="border border-border px-3 py-2">Pts</th><th className="border border-border px-3 py-2">Performance</th></tr></thead>
          <tbody>{rows.map(r=><tr key={r.code}><td className="border border-border px-3 py-2">{r.area}{!r.countsForTotal?" *":""}</td><td className="border border-border px-3 py-2 text-center">{r.pct}</td><td className="border border-border px-3 py-2 text-center font-medium">{r.grade}</td><td className="border border-border px-3 py-2 text-center">{r.points}</td><td className="border border-border px-3 py-2">{r.descriptor}</td></tr>)}</tbody>
        </table>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-[#fafcfd] px-4 py-3 text-sm">
          <div><strong className="text-[#315a65]">Total points: {totalPoints} / {maxPoints}</strong> <span className="text-muted">({graded} of {counted} learning areas marked)</span></div>
          <div className="font-medium">Position: {myRank ?? "—"}{rankedCount ? ` of ${rankedCount}` : ""}</div>
        </div>
        {rows.some(r=>!r.countsForTotal) && <p className="mt-1 text-xs text-muted">* Assessed at school level; not included in the total.</p>}

        <div className="mt-5 grid gap-4 sm:grid-cols-2 text-sm">
          <div className="rounded-lg border border-border overflow-hidden"><div className="bg-[#eaf1f7] px-3 py-2 font-medium text-muted text-xs uppercase tracking-wide">Class teacher's comment</div><div className="p-3 min-h-[56px]">{comment?.teacherComment || "—"}</div></div>
          <div className="rounded-lg border border-border overflow-hidden"><div className="bg-[#eaf1f7] px-3 py-2 font-medium text-muted text-xs uppercase tracking-wide">Principal's comment</div><div className="p-3 min-h-[56px]">{comment?.principalComment || "—"}</div></div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 text-sm text-muted">
          <div>Class teacher's signature: ________________________</div>
          <div>Principal's signature: ________________________</div>
        </div>

        <div className="mt-5 rounded-lg border border-border bg-[#fafcfd] px-3 py-2 text-[11px] text-muted">
          <strong>Performance levels:</strong> EE1 90-100% (8) | EE2 75-89% (7) | ME1 58-74% (6) | ME2 41-57% (5) | AE1 31-40% (4) | AE2 21-30% (3) | BE1 11-20% (2) | BE2 1-10% (1)
        </div>
      </div>
    </div>
  );
}
