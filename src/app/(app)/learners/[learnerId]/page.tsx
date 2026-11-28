import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { gradeScore } from "@/lib/cbe/grading";

export const metadata = { title: "Learner Profile" };

export default async function LearnerProfilePage({ params }: { params: Promise<{ learnerId: string }> }) {
  const { learnerId } = await params;
  const session = await getSession();
  const id = Number(learnerId);
  if (!session || !Number.isFinite(id)) notFound();
  let learner: any = null; let rows: any[] = []; let error = "";
  try {
    learner = await db.learner.findFirst({ where: { id, schoolId: session.schoolId }, include: { enrolments: { include: { classGroup: { include: { academicYear: true } } } } } });
    if (!learner) notFound();
    const scores = await db.score.findMany({ where: { learnerId: id }, include: { paper: { include: { exam: { include: { term: { include: { academicYear: true } } } }, learningArea: true } } }, orderBy: { updatedAt: "desc" }, take: 500 });
    const byExam = new Map<number, any>();
    for (const s of scores) {
      const ex = s.paper.exam;
      if (!byExam.has(ex.id)) byExam.set(ex.id, { exam: ex, items: [] });
      const g = s.status === "absent" || s.rawScore == null ? null : gradeScore(Number(s.rawScore), Number(s.paper.maxScore));
      byExam.get(ex.id).items.push({ area: s.paper.learningArea.code, raw: s.status === "absent" ? "AB" : s.rawScore == null ? "—" : String(s.rawScore), grade: g?.code || (s.status === "absent" ? "AB" : "—"), points: g?.points ?? 0 });
    }
    rows = [...byExam.values()].map((r) => ({ ...r, totalPoints: r.items.reduce((a: number, i: any) => a + i.points, 0), count: r.items.length }));
  } catch (e: any) { error = e.message; }

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Learner Profile</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{learner ? [learner.surname, learner.firstName, learner.lastName].filter(Boolean).join(" ") : "Learner"}</h1>
      <p className="mt-2 text-muted">Admission: {learner?.admissionNo} · Status: {learner?.status}</p>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      {rows.length > 0 && <section className="mt-6 rounded-2xl border border-border bg-surface p-5 shadow-sm"><h2 className="font-semibold">Performance trend</h2><div className="mt-4 space-y-3">{rows.map((r:any)=>{ const max=r.count*8 || 1; const pct=Math.round((r.totalPoints/max)*100); return <div key={r.exam.id}><div className="flex justify-between text-sm"><span>{r.exam.name}</span><span className="text-muted">{r.totalPoints}/{max} ({pct}%)</span></div><div className="mt-1 h-2.5 rounded-full bg-bg/80 overflow-hidden"><div className="h-full bg-primary rounded-full" style={{width:`${pct}%`}} /></div></div>; })}</div></section>}
      <div className="mt-6 space-y-4">
        {rows.map((r) => (
          <section key={r.exam.id} className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">{r.exam.name}</h2><span className="text-sm text-muted">T{r.exam.term.number} {r.exam.term.academicYear.year} · {r.totalPoints} pts</span></div>
            <div className="mt-3 flex flex-wrap gap-2">{r.items.map((i: any) => <span key={i.area} className="rounded-lg bg-bg/60 border border-border px-2.5 py-1 text-xs">{i.area}: {i.raw} ({i.grade})</span>)}</div>
          </section>
        ))}
        {!rows.length && !error && <div className="rounded-2xl border border-border bg-surface p-8 text-center text-muted">No exam scores found for this learner.</div>}
      </div>
    </div>
  );
}
