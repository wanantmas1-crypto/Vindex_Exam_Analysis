import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { buildClassSheet } from "@/lib/cbe/sheet";
import { DEFAULT_BANDS } from "@/lib/cbe/grading";

export const metadata = { title: "Compare" };

async function getSheet(exam: any, cls: any) {
  const papers = await db.examPaper.findMany({ where: { examId: exam.id, grade: cls.grade }, include: { learningArea: true } });
  const paperIds = papers.map(p => p.id);
  const learnerIds = cls.enrolments.map((e: any) => e.learnerId);
  const scores = paperIds.length && learnerIds.length ? await db.score.findMany({ where: { paperId: { in: paperIds }, learnerId: { in: learnerIds } } }) : [];
  const scoreMap: Record<string, number | null | undefined> = {};
  for (const s of scores) scoreMap[`${s.learnerId}:${papers.find(p=>p.id===s.paperId)?.learningArea.code}`] = s.status === "absent" ? null : s.rawScore == null ? undefined : Number(s.rawScore);
  const learners = cls.enrolments.map((e: any) => e.learner).map((l: any) => ({ id: l.id, admissionNo: l.admissionNo, name: [l.surname, l.firstName, l.lastName].filter(Boolean).join(" ") }));
  return buildClassSheet({ learners, papers: papers.map(p=>({ code:p.learningArea.code, maxScore:Number(p.maxScore), countsForTotal:p.learningArea.countsForTotal, weight:Number(p.weight) })), scores: scoreMap, bands: DEFAULT_BANDS, withRank: true, useWeights: exam.useWeights });
}

export default async function ComparePage({ params }: { params: Promise<{ examId: string; classId: string }> }) {
  const { examId, classId } = await params;
  const session = await getSession();
  const eId = Number(examId), cId = Number(classId);
  if (!session) notFound();
  let exam: any, cls: any, prev: any = null, curRows: any[] = [], prevRows: any[] = [], error = "";
  try {
    exam = await db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId }, include: { term: true } });
    cls = await db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } });
    if (!exam || !cls) notFound();
    prev = await db.exam.findFirst({ where: { schoolId: session.schoolId, termId: exam.termId, id: { not: eId }, createdAt: { lt: exam.createdAt } }, orderBy: { createdAt: "desc" } });
    curRows = await getSheet(exam, cls);
    if (prev) prevRows = await getSheet(prev, cls);
  } catch (e: any) { error = e.message; }
  const prevMap = new Map(prevRows.map((r: any) => [r.learner.id, r]));
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Compare</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{exam?.name} vs {prev?.name || "No previous exam"}</h1>
      <p className="mt-2 text-muted">Grade {cls?.grade} {cls?.stream} · points comparison.</p>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
        <table className="w-full min-w-[640px] text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-3 py-3">Learner</th><th className="px-3 py-3">Previous</th><th className="px-3 py-3">Current</th><th className="px-3 py-3">Delta</th></tr></thead>
          <tbody>{curRows.map((r:any) => { const p = prevMap.get(r.learner.id); const delta = p ? r.summary.totalPoints - p.summary.totalPoints : null; return <tr key={r.learner.id} className="border-t border-border"><td className="px-3 py-2 font-medium">{r.learner.name}</td><td className="px-3 py-2 text-muted">{p ? p.summary.totalPoints : "—"}</td><td className="px-3 py-2">{r.summary.totalPoints}</td><td className={`px-3 py-2 ${delta==null?"text-muted":delta>0?"text-success":delta<0?"text-danger":"text-muted"}`}>{delta==null?"—":delta>0?`+${delta}`:delta}</td></tr>; })}
          {!curRows.length && <tr><td colSpan={4} className="px-4 py-8 text-center text-muted">No data.</td></tr>}
          </tbody></table>
      </div>
    </div>
  );
}
