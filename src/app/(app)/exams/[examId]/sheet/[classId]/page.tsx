import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { buildClassSheet } from "@/lib/cbe/sheet";
import { DEFAULT_BANDS } from "@/lib/cbe/grading";

export const metadata = { title: "Class Sheet" };

export default async function ClassSheetPage({ params }: { params: Promise<{ examId: string; classId: string }> }) {
  const { examId, classId } = await params;
  const session = await getSession();
  const eId = Number(examId), cId = Number(classId);
  if (!session || !Number.isFinite(eId) || !Number.isFinite(cId)) notFound();
  let exam: any = null, cls: any = null, rows: any[] = [], papers: any[] = [], error = "";
  try {
    [exam, cls] = await Promise.all([
      db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId }, include: { term: { include: { academicYear: true } } } }),
      db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } }),
    ]);
    if (!exam || !cls) notFound();
    papers = await db.examPaper.findMany({ where: { examId: eId, grade: cls.grade }, include: { learningArea: true }, orderBy: { learningArea: { name: "asc" } } });
    const paperIds = papers.map((p) => p.id);
    const learnerIds = cls.enrolments.map((e: any) => e.learnerId);
    const scores = paperIds.length && learnerIds.length ? await db.score.findMany({ where: { paperId: { in: paperIds }, learnerId: { in: learnerIds } } }) : [];
    const scoreMap: Record<string, number | null | undefined> = {};
    for (const s of scores) scoreMap[`${s.learnerId}:${papers.find(p=>p.id===s.paperId)?.learningArea.code}`] = s.status === "absent" ? null : s.rawScore == null ? undefined : Number(s.rawScore);
    const learners = cls.enrolments.map((e: any) => e.learner).sort((a: any, b: any) => `${a.surname} ${a.firstName}`.localeCompare(`${b.surname} ${b.firstName}`)).map((l: any) => ({ id: l.id, admissionNo: l.admissionNo, name: [l.surname, l.firstName, l.lastName].filter(Boolean).join(" "), assessmentNo: l.assessmentNo || "" }));
    rows = buildClassSheet({ learners, papers: papers.map((p) => ({ code: p.learningArea.code, maxScore: Number(p.maxScore), countsForTotal: p.learningArea.countsForTotal, weight: Number(p.weight) })), scores: scoreMap, bands: DEFAULT_BANDS, withRank: true, useWeights: exam.useWeights });
  } catch (e: any) { error = e.message; }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Class Sheet</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">{exam?.name || "Exam"} — Grade {cls?.grade} {cls?.stream}</h1>
          <p className="mt-2 text-muted">Raw marks are stored; grades and rankings are computed from CBE bands.</p>
        </div>
        <div className="flex gap-2"><a href={`/api/exams/${eId}/sheet/${cId}/export`} className="inline-flex h-11 items-center rounded-xl border border-border bg-surface px-5 text-sm font-semibold hover:bg-surface-alt">Export CSV</a><a href={`/api/exams/${eId}/sheet/${cId}/export-xlsx`} className="inline-flex h-11 items-center rounded-xl border border-border bg-surface px-5 text-sm font-semibold hover:bg-surface-alt">Export XLSX</a></div>
      </div>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">Database error: {error}</div>}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-bg/60 text-left text-muted"><tr><th className="px-3 py-3">#</th><th className="px-3 py-3">Learner</th>{papers.map(p=><th key={p.id} className="px-3 py-3">{p.learningArea.code}</th>)}<th className="px-3 py-3">Total</th><th className="px-3 py-3">Rank</th></tr></thead>
          <tbody>
            {rows.map((r: any, i: number) => (
              <tr key={r.learner.id} className="border-t border-border">
                <td className="px-3 py-2 text-muted">{i+1}</td>
                <td className="px-3 py-2 font-medium"><a href={`/exams/${eId}/report/${cId}/${r.learner.id}`} className="hover:underline text-primary">{r.learner.name}</a></td>
                {papers.map((p: any) => { const c = r.cells[p.learningArea.code]; return <td key={p.id} className="px-3 py-2 text-muted">{c?.state === "graded" ? `${c.raw} (${c.result?.code})` : c?.state === "absent" ? "AB" : "—"}</td>; })}
                <td className="px-3 py-2 font-medium">{r.summary.totalPoints}/{r.summary.maxPoints}</td>
                <td className="px-3 py-2">{r.rank ?? "—"}</td>
              </tr>
            ))}
            {!rows.length && !error && <tr><td className="px-4 py-8 text-center text-muted" colSpan={papers.length + 4}>No data available. Ensure class has learners and exam has papers/scores.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
