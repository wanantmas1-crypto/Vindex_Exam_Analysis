import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { buildClassSheet } from "@/lib/cbe/sheet";
import { DEFAULT_BANDS } from "@/lib/cbe/grading";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Term Analysis" };

export default async function TermAnalysisPage({ params }: { params: Promise<{ termId: string }> }) {
  const { termId } = await params;
  const session = await getSession();
  const tId = Number(termId);
  if (!session || !Number.isFinite(tId)) notFound();
  let term: any = null; let exams: any[] = []; let classes: any[] = []; let error = "";
  try {
    term = await db.term.findFirst({ where: { id: tId, academicYear: { schoolId: session.schoolId } }, include: { academicYear: true } });
    if (!term) notFound();
    [exams, classes] = await Promise.all([
      db.exam.findMany({ where: { termId: tId, schoolId: session.schoolId }, orderBy: { createdAt: "asc" } }),
      db.classGroup.findMany({ where: { schoolId: session.schoolId, academicYearId: term.academicYearId }, include: { enrolments: { include: { learner: true } } }, orderBy: [{ grade: "asc" }, { stream: "asc" }] }),
    ]);
  } catch (e: any) { error = e.message; }

  const classSummaries: any[] = [];
  for (const cls of classes) {
    const learnerTotals = new Map<number, { name: string; total: number; count: number }>();
    for (const e of cls.enrolments) {
      const l = e.learner;
      learnerTotals.set(l.id, { name: [l.surname, l.firstName, l.lastName].filter(Boolean).join(" "), total: 0, count: 0 });
    }
    const examAvgs: { exam: string; avg: number }[] = [];
    const subjectAgg = new Map<string, { total: number; count: number }>();
    for (const exam of exams) {
      try {
        const papers = await db.examPaper.findMany({ where: { examId: exam.id, grade: cls.grade }, include: { learningArea: true } });
        const paperIds = papers.map(p => p.id); const learnerIds = cls.enrolments.map((e: any) => e.learnerId);
        const scores = paperIds.length && learnerIds.length ? await db.score.findMany({ where: { paperId: { in: paperIds }, learnerId: { in: learnerIds } } }) : [];
        const scoreMap: Record<string, number | null | undefined> = {};
        for (const s of scores) scoreMap[`${s.learnerId}:${papers.find(p=>p.id===s.paperId)?.learningArea.code}`] = s.status === "absent" ? null : s.rawScore == null ? undefined : Number(s.rawScore);
        const learners = cls.enrolments.map((e: any) => ({ id: e.learner.id, admissionNo: e.learner.admissionNo, name: learnerTotals.get(e.learner.id)?.name || "" }));
        const rows = buildClassSheet({ learners, papers: papers.map(p=>({ code:p.learningArea.code, maxScore:Number(p.maxScore), countsForTotal:p.learningArea.countsForTotal, weight:Number(p.weight) })), scores: scoreMap, bands: DEFAULT_BANDS, withRank: false, useWeights: exam.useWeights });
        const complete = rows.filter((r:any)=>r.complete);
        if (complete.length) examAvgs.push({ exam: exam.name, avg: complete.reduce((a:number,r:any)=>a+r.summary.totalPoints,0)/complete.length });
        for (const r of rows) { const lt = learnerTotals.get(r.learner.id); if (lt && r.complete) { lt.total += r.summary.totalPoints; lt.count += 1; } }
        for (const p of papers) {
          const vals = rows.map((r:any)=>r.cells[p.learningArea.code]).filter((c:any)=>c?.state==="graded").map((c:any)=>Number(c.points));
          if (!vals.length) continue;
          const a = subjectAgg.get(p.learningArea.code) || { total: 0, count: 0 };
          a.total += vals.reduce((x:number,y:number)=>x+y,0); a.count += vals.length;
          subjectAgg.set(p.learningArea.code, a);
        }
      } catch {}
    }
    const ranked = [...learnerTotals.values()].filter(x => x.count > 0).map(x => ({ ...x, avg: x.total / x.count })).sort((a,b)=>b.avg-a.avg);
    const subjectInsights = [...subjectAgg.entries()].map(([code,v])=>({ code, avg: v.total/v.count })).sort((a,b)=>b.avg-a.avg);
    classSummaries.push({ cls, ranked, examAvgs, subjectInsights });
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4 print:hidden"><div><p className="text-sm font-semibold uppercase tracking-wider text-primary">Term Analysis</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Term {term?.number} {term?.academicYear?.year}</h1><p className="mt-2 text-muted">Average points across {exams.length} exam(s), trends, and subject insights.</p></div><PrintButton /></div>
      <div className="hidden print:block mb-4"><h1 className="text-2xl font-bold">Term {term?.number} {term?.academicYear?.year} — Analysis</h1></div>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <div className="mt-6 space-y-6">
        {classSummaries.map(({ cls, ranked, examAvgs, subjectInsights }) => {
          const maxExamAvg = Math.max(1, ...examAvgs.map((e:any)=>e.avg));
          return (
          <section key={cls.id} className="rounded-2xl border border-border bg-surface p-6 shadow-sm print:shadow-none print:break-inside-avoid">
            <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Grade {cls.grade} {cls.stream}</h2><a href={`/terms/${tId}/reports/${cls.id}`} className="text-sm font-medium text-primary hover:underline print:hidden">Term reports</a></div>

            {examAvgs.length > 0 && <div className="mt-4"><h3 className="text-sm font-semibold text-muted uppercase tracking-wider">Exam trend (class avg points)</h3><div className="mt-2 space-y-2">{examAvgs.map((e:any)=> <div key={e.exam} className="flex items-center gap-3 text-sm"><div className="w-32 truncate">{e.exam}</div><div className="flex-1 h-2.5 rounded-full bg-bg/80 overflow-hidden"><div className="h-full bg-primary rounded-full" style={{width:`${(e.avg/maxExamAvg)*100}%`}} /></div><div className="w-16 text-right text-muted">{e.avg.toFixed(1)}</div></div>)}</div></div>}

            {subjectInsights.length > 0 && <div className="mt-5"><h3 className="text-sm font-semibold text-muted uppercase tracking-wider">Subject averages (points)</h3><div className="mt-2 grid gap-2 sm:grid-cols-2">{subjectInsights.map((s:any)=> <div key={s.code} className="flex items-center gap-2 text-sm"><span className="w-20 font-medium">{s.code}</span><div className="flex-1 h-2 rounded-full bg-bg/80 overflow-hidden"><div className="h-full bg-primary/80 rounded-full" style={{width:`${(s.avg/8)*100}%`}} /></div><span className="w-12 text-right text-muted">{s.avg.toFixed(2)}</span></div>)}</div></div>}

            <div className="mt-5 overflow-x-auto"><h3 className="text-sm font-semibold text-muted uppercase tracking-wider mb-2">Learner ranking (avg points)</h3><table className="w-full text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-3 py-2">#</th><th className="px-3 py-2">Learner</th><th className="px-3 py-2">Exams counted</th><th className="px-3 py-2">Avg points</th></tr></thead><tbody>{ranked.map((r:any,i:number)=><tr key={r.name+i} className="border-t border-border"><td className="px-3 py-2 text-muted">{i+1}</td><td className="px-3 py-2 font-medium">{r.name}</td><td className="px-3 py-2 text-muted">{r.count}</td><td className="px-3 py-2">{r.avg.toFixed(2)}</td></tr>)}{!ranked.length && <tr><td colSpan={4} className="px-4 py-6 text-center text-muted">No complete exam data.</td></tr>}</tbody></table></div>
          </section>);
        })}
      </div>
    </div>
  );
}
