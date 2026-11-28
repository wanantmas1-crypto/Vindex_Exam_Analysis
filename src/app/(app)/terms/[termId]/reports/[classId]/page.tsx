import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { buildClassSheet } from "@/lib/cbe/sheet";
import { DEFAULT_BANDS } from "@/lib/cbe/grading";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Term Report Cards" };

export default async function TermReportsPage({ params }: { params: Promise<{ termId: string; classId: string }> }) {
  const { termId, classId } = await params;
  const session = await getSession();
  const tId = Number(termId), cId = Number(classId);
  if (!session) notFound();
  let term: any, cls: any, school: any, exams: any[] = [], error = "";
  try {
    [term, cls, school] = await Promise.all([
      db.term.findFirst({ where: { id: tId, academicYear: { schoolId: session.schoolId } }, include: { academicYear: true } }),
      db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } }),
      db.school.findUnique({ where: { id: session.schoolId } }),
    ]);
    if (!term || !cls) notFound();
    exams = await db.exam.findMany({ where: { termId: tId, schoolId: session.schoolId }, orderBy: { createdAt: "asc" } });
  } catch (e: any) { error = e.message; }

  const learners = (cls?.enrolments || []).map((e: any) => e.learner).sort((a:any,b:any)=>`${a.surname} ${a.firstName}`.localeCompare(`${b.surname} ${b.firstName}`));
  const perExam: Record<number, any[]> = {};
  for (const exam of exams) {
    const papers = await db.examPaper.findMany({ where: { examId: exam.id, grade: cls.grade }, include: { learningArea: true } });
    const paperIds = papers.map(p=>p.id); const learnerIds = learners.map((l:any)=>l.id);
    const scores = paperIds.length && learnerIds.length ? await db.score.findMany({ where: { paperId: { in: paperIds }, learnerId: { in: learnerIds } } }) : [];
    const scoreMap: Record<string, number | null | undefined> = {};
    for (const s of scores) scoreMap[`${s.learnerId}:${papers.find(p=>p.id===s.paperId)?.learningArea.code}`] = s.status === "absent" ? null : s.rawScore == null ? undefined : Number(s.rawScore);
    perExam[exam.id] = buildClassSheet({ learners: learners.map((l:any)=>({id:l.id, admissionNo:l.admissionNo, name:[l.surname,l.firstName,l.lastName].filter(Boolean).join(" ")})), papers: papers.map(p=>({code:p.learningArea.code,maxScore:Number(p.maxScore),countsForTotal:p.learningArea.countsForTotal,weight:Number(p.weight)})), scores: scoreMap, bands: DEFAULT_BANDS, withRank: true, useWeights: exam.useWeights });
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between print:hidden"><div><p className="text-sm font-semibold uppercase tracking-wider text-primary">Term Reports</p><h1 className="text-2xl font-bold">Term {term?.number} {term?.academicYear?.year} — G{cls?.grade}{cls?.stream}</h1></div><div className="flex gap-2"><a href={`/api/terms/${tId}/report-pdf/${cId}`} className="h-10 inline-flex items-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold hover:bg-surface-alt">Download PDF</a><PrintButton /></div></div>
      {error && <div className="mb-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm print:hidden">{error}</div>}
      {learners.map((l:any) => (
        <div key={l.id} className="mb-6 rounded-2xl border border-border bg-white p-8 shadow-sm print:shadow-none print:border print:break-after-page">
          <div className="flex items-start justify-between gap-3 border-b border-border pb-3"><div className="text-center flex-1"><div className="text-xl font-bold text-[#315a65]">{school?.name}</div><div className="text-sm text-muted">Term {term?.number} {term?.academicYear?.year} · Grade {cls?.grade} {cls?.stream}</div><div className="font-semibold mt-1">{[l.surname,l.firstName,l.lastName].filter(Boolean).join(" ")} ({l.admissionNo})</div></div><a href={`/api/terms/${tId}/report-pdf/${cId}/${l.id}`} className="text-xs text-primary hover:underline print:hidden shrink-0">PDF</a></div>
          <table className="mt-4 w-full text-sm border-collapse"><thead><tr className="bg-[#f4f7f8]"><th className="border border-border px-2 py-1 text-left">Exam</th><th className="border border-border px-2 py-1">Points</th><th className="border border-border px-2 py-1">Max</th><th className="border border-border px-2 py-1">Rank</th></tr></thead><tbody>
            {exams.map(ex => { const row = (perExam[ex.id]||[]).find((r:any)=>r.learner.id===l.id); return <tr key={ex.id}><td className="border border-border px-2 py-1">{ex.name}</td><td className="border border-border px-2 py-1 text-center">{row?.summary.totalPoints ?? "—"}</td><td className="border border-border px-2 py-1 text-center">{row?.summary.maxPoints ?? "—"}</td><td className="border border-border px-2 py-1 text-center">{row?.rank ?? "—"}</td></tr>; })}
          </tbody></table>
        </div>
      ))}
    </div>
  );
}
