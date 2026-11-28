import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { buildClassSheet, subjectDistribution } from "@/lib/cbe/sheet";
import { DEFAULT_BANDS } from "@/lib/cbe/grading";

export const metadata = { title: "Exam Analysis" };

export default async function ExamAnalysisPage({ params }: { params: Promise<{ examId: string }> }) {
  const { examId } = await params;
  const session = await getSession();
  const eId = Number(examId);
  if (!session || !Number.isFinite(eId)) notFound();
  let exam: any = null; let classes: any[] = []; let error = "";
  try {
    exam = await db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId }, include: { term: { include: { academicYear: true } } } });
    if (!exam) notFound();
    classes = await db.classGroup.findMany({ where: { schoolId: session.schoolId, academicYearId: exam.term.academicYearId }, include: { enrolments: { include: { learner: true } } }, orderBy: [{ grade: "asc" }, { stream: "asc" }] });
  } catch (e: any) { error = e.message; }

  const classBlocks: any[] = [];
  if (exam) {
    for (const cls of classes) {
      try {
        const papers = await db.examPaper.findMany({ where: { examId: eId, grade: cls.grade }, include: { learningArea: true }, orderBy: { learningArea: { name: "asc" } } });
        const paperIds = papers.map((p) => p.id);
        const learnerIds = cls.enrolments.map((e: any) => e.learnerId);
        const scores = paperIds.length && learnerIds.length ? await db.score.findMany({ where: { paperId: { in: paperIds }, learnerId: { in: learnerIds } } }) : [];
        const scoreMap: Record<string, number | null | undefined> = {};
        for (const s of scores) scoreMap[`${s.learnerId}:${papers.find(p => p.id === s.paperId)?.learningArea.code}`] = s.status === "absent" ? null : s.rawScore == null ? undefined : Number(s.rawScore);
        const learners = cls.enrolments.map((e: any) => e.learner).sort((a: any,b: any)=>`${a.surname} ${a.firstName}`.localeCompare(`${b.surname} ${b.firstName}`)).map((l:any)=>({ id:l.id, admissionNo:l.admissionNo, name:[l.surname,l.firstName,l.lastName].filter(Boolean).join(" ") }));
        const rows = buildClassSheet({ learners, papers: papers.map(p=>({ code:p.learningArea.code, maxScore:Number(p.maxScore), countsForTotal:p.learningArea.countsForTotal, weight:Number(p.weight) })), scores: scoreMap, bands: DEFAULT_BANDS, withRank: true, useWeights: exam.useWeights });
        const dist = subjectDistribution(rows, papers.map(p=>({ code:p.learningArea.code, maxScore:Number(p.maxScore) })), DEFAULT_BANDS);
        classBlocks.push({ cls, papers, rows, dist });
      } catch {}
    }
  }

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Analysis</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{exam?.name || "Exam"} analysis</h1>
      <p className="mt-2 text-muted">Class performance, subject distributions, and ranking overview.</p>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <div className="mt-6 space-y-6">
        {classBlocks.map(({ cls, papers, rows, dist }) => (
          <section key={cls.id} className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Grade {cls.grade} {cls.stream}</h2><Link href={`/exams/${eId}/sheet/${cls.id}`} className="text-sm font-medium text-primary hover:underline">Open sheet</Link></div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-3 py-2">Subject</th>{DEFAULT_BANDS.map(b=><th key={b.code} className="px-3 py-2">{b.code}</th>)}</tr></thead>
                <tbody>{papers.map((p:any)=> { const maxC = Math.max(1, ...DEFAULT_BANDS.map(b => dist[p.learningArea.code]?.[b.code] ?? 0)); return <tr key={p.id} className="border-t border-border"><td className="px-3 py-2 font-medium">{p.learningArea.code}</td>{DEFAULT_BANDS.map(b=>{ const c = dist[p.learningArea.code]?.[b.code] ?? 0; return <td key={b.code} className="px-3 py-2"><div className="flex items-center gap-2"><div className="h-2 rounded bg-primary/20 w-16 overflow-hidden"><div className="h-full bg-primary" style={{width:`${(c/maxC)*100}%`}} /></div><span className="text-xs text-muted">{c}</span></div></td>; })}</tr>; })}{!papers.length && <tr><td className="px-3 py-4 text-muted" colSpan={DEFAULT_BANDS.length+1}>No papers.</td></tr>}</tbody>
              </table>
            </div>
            <div className="mt-4 text-sm text-muted">Learners: {rows.length} · Complete rankings: {rows.filter((r:any)=>r.complete).length}</div>
          </section>
        ))}
        {!classBlocks.length && !error && <div className="rounded-2xl border border-border bg-surface p-8 text-center text-muted">No class data available.</div>}
      </div>
    </div>
  );
}
