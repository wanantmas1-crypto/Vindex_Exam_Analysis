import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { buildClassSheet } from "@/lib/cbe/sheet";
import { DEFAULT_BANDS } from "@/lib/cbe/grading";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Compare" };

async function getSheet(exam: any, cls: any) {
  const papers = await db.examPaper.findMany({ where: { examId: exam.id, grade: cls.grade }, include: { learningArea: true } });
  const paperIds = papers.map(p => p.id);
  const learnerIds = cls.enrolments.map((e: any) => e.learnerId);
  const scores = paperIds.length && learnerIds.length ? await db.score.findMany({ where: { paperId: { in: paperIds }, learnerId: { in: learnerIds } } }) : [];
  const scoreMap: Record<string, number | null | undefined> = {};
  for (const s of scores) scoreMap[`${s.learnerId}:${papers.find(p=>p.id===s.paperId)?.learningArea.code}`] = s.status === "absent" ? null : s.rawScore == null ? undefined : Number(s.rawScore);
  const learners = cls.enrolments.map((e: any) => e.learner).map((l: any) => ({ id: l.id, admissionNo: l.admissionNo, name: [l.surname, l.firstName, l.lastName].filter(Boolean).join(" ") }));
  const rows = buildClassSheet({ learners, papers: papers.map(p=>({ code:p.learningArea.code, maxScore:Number(p.maxScore), countsForTotal:p.learningArea.countsForTotal, weight:Number(p.weight) })), scores: scoreMap, bands: DEFAULT_BANDS, withRank: true, useWeights: exam.useWeights });
  return { rows, papers };
}

export default async function ComparePage({ params }: { params: Promise<{ examId: string; classId: string }> }) {
  const { examId, classId } = await params;
  const session = await getSession();
  const eId = Number(examId), cId = Number(classId);
  if (!session) notFound();
  let exam: any, cls: any, prev: any = null, cur: any = { rows: [], papers: [] }, prevData: any = { rows: [], papers: [] }, error = "";
  try {
    exam = await db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId }, include: { term: true } });
    cls = await db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } });
    if (!exam || !cls) notFound();
    prev = await db.exam.findFirst({ where: { schoolId: session.schoolId, termId: exam.termId, id: { not: eId }, createdAt: { lt: exam.createdAt } }, orderBy: { createdAt: "desc" } });
    cur = await getSheet(exam, cls);
    if (prev) prevData = await getSheet(prev, cls);
  } catch (e: any) { error = e.message; }
  const prevMap = new Map(prevData.rows.map((r: any) => [r.learner.id, r]));
  const curRows = cur.rows;
  const improved = curRows.filter((r:any)=>{ const p:any = prevMap.get(r.learner.id); return p && r.summary.totalPoints > p.summary.totalPoints; }).length;
  const declined = curRows.filter((r:any)=>{ const p:any = prevMap.get(r.learner.id); return p && r.summary.totalPoints < p.summary.totalPoints; }).length;
  const curAvg = curRows.length ? curRows.reduce((a:number,r:any)=>a+r.summary.totalPoints,0)/curRows.length : 0;
  const prevAvg = prevData.rows.length ? prevData.rows.reduce((a:number,r:any)=>a+r.summary.totalPoints,0)/prevData.rows.length : 0;

  // subject-level deltas
  const subjectDeltas = cur.papers.map((p:any) => {
    const code = p.learningArea.code;
    const curVals = curRows.map((r:any)=>r.cells[code]).filter((c:any)=>c?.state==="graded").map((c:any)=>Number(c.points));
    const prevVals = prevData.rows.map((r:any)=>r.cells[code]).filter((c:any)=>c?.state==="graded").map((c:any)=>Number(c.points));
    const cAvg = curVals.length ? curVals.reduce((a:number,b:number)=>a+b,0)/curVals.length : null;
    const pAvg = prevVals.length ? prevVals.reduce((a:number,b:number)=>a+b,0)/prevVals.length : null;
    return { code, cur: cAvg, prev: pAvg, delta: cAvg!=null && pAvg!=null ? cAvg-pAvg : null };
  });

  return (
    <div>
      <div className="flex items-center justify-between gap-4 print:hidden"><div><p className="text-sm font-semibold uppercase tracking-wider text-primary">Compare</p><h1 className="mt-2 text-3xl font-bold tracking-tight">{exam?.name} vs {prev?.name || "No previous exam"}</h1><p className="mt-2 text-muted">Grade {cls?.grade} {cls?.stream} · points and subject comparison.</p></div><PrintButton /></div>
      <div className="hidden print:block mb-4"><h1 className="text-2xl font-bold">{exam?.name} vs {prev?.name || "—"} — Grade {cls?.grade}{cls?.stream}</h1></div>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}

      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm"><div className="text-xs text-muted">Class avg (current)</div><div className="text-xl font-bold">{curAvg.toFixed(1)}</div></div>
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm"><div className="text-xs text-muted">Class avg (previous)</div><div className="text-xl font-bold">{prev ? prevAvg.toFixed(1) : "—"}</div></div>
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm"><div className="text-xs text-muted">Improved</div><div className="text-xl font-bold text-success">{improved}</div></div>
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm"><div className="text-xs text-muted">Declined</div><div className="text-xl font-bold text-danger">{declined}</div></div>
      </div>

      {subjectDeltas.length > 0 && <section className="mt-6 rounded-2xl border border-border bg-surface p-6 shadow-sm print:break-inside-avoid"><h2 className="font-semibold">Subject deltas (avg points)</h2><div className="mt-4 space-y-2">{subjectDeltas.map((s:any)=>{ const d = s.delta; const w = Math.min(100, Math.abs(d||0)/8*100); return <div key={s.code} className="flex items-center gap-3 text-sm"><div className="w-24 font-medium">{s.code}</div><div className="w-20 text-muted">{s.prev==null?"—":s.prev.toFixed(2)}</div><div className="w-20">{s.cur==null?"—":s.cur.toFixed(2)}</div><div className="flex-1 h-2.5 rounded-full bg-bg/80 overflow-hidden"><div className={`h-full rounded-full ${d==null?"bg-muted/30":d>=0?"bg-success":"bg-danger"}`} style={{width:`${d==null?0:w}%`}} /></div><div className={`w-16 text-right font-medium ${d==null?"text-muted":d>0?"text-success":d<0?"text-danger":"text-muted"}`}>{d==null?"—":d>0?`+${d.toFixed(2)}`:d.toFixed(2)}</div></div>; })}</div></section>}

      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm print:break-inside-avoid">
        <table className="w-full min-w-[640px] text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-3 py-3">Learner</th><th className="px-3 py-3">Previous</th><th className="px-3 py-3">Current</th><th className="px-3 py-3">Delta</th></tr></thead>
          <tbody>{curRows.map((r:any) => { const p: any = prevMap.get(r.learner.id); const delta = p ? r.summary.totalPoints - p.summary.totalPoints : null; return <tr key={r.learner.id} className="border-t border-border"><td className="px-3 py-2 font-medium">{r.learner.name}</td><td className="px-3 py-2 text-muted">{p ? p.summary.totalPoints : "—"}</td><td className="px-3 py-2">{r.summary.totalPoints}</td><td className={`px-3 py-2 font-medium ${delta==null?"text-muted":delta>0?"text-success":delta<0?"text-danger":"text-muted"}`}>{delta==null?"—":delta>0?`+${delta}`:delta}</td></tr>; })}
          {!curRows.length && <tr><td colSpan={4} className="px-4 py-8 text-center text-muted">No data.</td></tr>}
          </tbody></table>
      </div>
    </div>
  );
}
