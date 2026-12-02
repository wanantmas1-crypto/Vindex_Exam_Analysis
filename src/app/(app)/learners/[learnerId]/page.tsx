import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { gradeScore } from "@/lib/cbe/grading";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Learner Profile" };

async function deleteLearner(formData: FormData) {
  "use server";
  const session = await getSession();
  if (!session || session.role !== "admin") redirect("/login");
  const learnerId = Number(formData.get("learnerId"));
  if (!learnerId) return;
  await db.learner.deleteMany({ where: { id: learnerId, schoolId: session.schoolId } });
  redirect("/learners");
}

export default async function LearnerProfilePage({ params }: { params: Promise<{ learnerId: string }> }) {
  const { learnerId } = await params;
  const session = await getSession();
  const id = Number(learnerId);
  if (!session || !Number.isFinite(id)) notFound();
  let learner: any = null; let rows: any[] = []; let subjectStats: any[] = []; let error = "";
  try {
    learner = await db.learner.findFirst({ where: { id, schoolId: session.schoolId }, include: { enrolments: { include: { classGroup: { include: { academicYear: true } } } } } });
    if (!learner) notFound();
    const scores = await db.score.findMany({ where: { learnerId: id }, include: { paper: { include: { exam: { include: { term: { include: { academicYear: true } } } }, learningArea: true } } }, take: 1000 });
    const byExam = new Map<number, any>();
    const bySubject = new Map<string, { code: string; name: string; total: number; count: number }>();
    for (const s of scores) {
      const ex = s.paper.exam;
      if (!byExam.has(ex.id)) byExam.set(ex.id, { exam: ex, items: [], createdAt: ex.createdAt });
      const g = s.status === "absent" || s.rawScore == null ? null : gradeScore(Number(s.rawScore), Number(s.paper.maxScore));
      const item = { area: s.paper.learningArea.code, areaName: s.paper.learningArea.name, raw: s.status === "absent" ? "AB" : s.rawScore == null ? "—" : String(s.rawScore), grade: g?.code || (s.status === "absent" ? "AB" : "—"), points: g?.points ?? 0, graded: !!g };
      byExam.get(ex.id).items.push(item);
      if (g) {
        const k = s.paper.learningArea.code;
        const ss = bySubject.get(k) || { code: k, name: s.paper.learningArea.name, total: 0, count: 0 };
        ss.total += g.points; ss.count += 1; bySubject.set(k, ss);
      }
    }
    rows = [...byExam.values()]
      .map((r) => ({ ...r, totalPoints: r.items.reduce((a: number, i: any) => a + i.points, 0), count: r.items.length, graded: r.items.filter((i:any)=>i.graded).length }))
      .sort((a,b) => new Date(a.exam.createdAt).getTime() - new Date(b.exam.createdAt).getTime());
    // movement
    for (let i=0; i<rows.length; i++) { rows[i].delta = i>0 ? rows[i].totalPoints - rows[i-1].totalPoints : null; }
    subjectStats = [...bySubject.values()].map(s => ({ ...s, avg: s.total / s.count })).sort((a,b)=>b.avg-a.avg);
  } catch (e: any) { error = e.message; }

  const strengths = subjectStats.filter(s => s.avg >= 7);
  const support = subjectStats.filter(s => s.avg <= 4);
  const name = learner ? [learner.surname, learner.firstName, learner.lastName].filter(Boolean).join(" ") : "Learner";
  const latest = rows[rows.length - 1];

  return (
    <div>
      <div className="flex items-center justify-between gap-4 print:hidden">
        <div><p className="text-sm font-semibold uppercase tracking-wider text-primary">Learner Profile</p><h1 className="mt-2 text-3xl font-bold tracking-tight">{name}</h1><p className="mt-2 text-muted">Admission: {learner?.admissionNo} · Status: {learner?.status}</p></div>
        <div className="flex items-center gap-2">
          <PrintButton />
          {session?.role === "admin" && (
            <>
              <a href={`/learners/${id}/edit`} className="h-10 inline-flex items-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold hover:bg-surface-alt">Edit</a>
              <form action={deleteLearner}><input type="hidden" name="learnerId" value={id} /><button className="h-10 rounded-xl border border-danger/30 px-4 text-sm font-semibold text-danger hover:bg-danger/10">Delete</button></form>
            </>
          )}
        </div>
      </div>
      <div className="hidden print:block mb-4"><h1 className="text-2xl font-bold">{name}</h1><p className="text-sm text-muted">Admission: {learner?.admissionNo} · Status: {learner?.status}</p></div>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}

      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm"><div className="text-xs text-muted">Exams</div><div className="text-xl font-bold">{rows.length}</div></div>
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm"><div className="text-xs text-muted">Latest points</div><div className="text-xl font-bold">{latest ? latest.totalPoints : "—"}</div></div>
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm"><div className="text-xs text-muted">Strengths</div><div className="text-xl font-bold text-success">{strengths.length}</div></div>
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm"><div className="text-xs text-muted">Needs support</div><div className="text-xl font-bold text-danger">{support.length}</div></div>
      </div>

      {rows.length > 0 && <section className="mt-6 rounded-2xl border border-border bg-surface p-5 shadow-sm print:break-inside-avoid"><h2 className="font-semibold">Performance trend</h2><div className="mt-4 space-y-3">{rows.map((r:any)=>{ const max=r.count*8 || 1; const pct=Math.round((r.totalPoints/max)*100); return <div key={r.exam.id}><div className="flex justify-between text-sm"><span>{r.exam.name} <span className="text-muted">· T{r.exam.term.number} {r.exam.term.academicYear.year}</span></span><span className="text-muted">{r.totalPoints}/{max} ({pct}%) {r.delta!=null && <span className={r.delta>0?"text-success":r.delta<0?"text-danger":"text-muted"}>{r.delta>0?`▲ +${r.delta}`:r.delta<0?`▼ ${r.delta}`:"● 0"}</span>}</span></div><div className="mt-1 h-2.5 rounded-full bg-bg/80 overflow-hidden"><div className="h-full bg-primary rounded-full" style={{width:`${pct}%`}} /></div></div>; })}</div></section>}

      {subjectStats.length > 0 && <section className="mt-6 rounded-2xl border border-border bg-surface p-5 shadow-sm print:break-inside-avoid"><h2 className="font-semibold">Subject averages</h2><div className="mt-4 space-y-2">{subjectStats.map(s => <div key={s.code} className="flex items-center gap-3 text-sm"><div className="w-28 truncate font-medium">{s.code}</div><div className="flex-1 h-2.5 rounded-full bg-bg/80 overflow-hidden"><div className={`h-full rounded-full ${s.avg>=7?"bg-success":s.avg<=4?"bg-danger":"bg-primary"}`} style={{width:`${(s.avg/8)*100}%`}} /></div><div className="w-20 text-right text-muted">{s.avg.toFixed(2)} avg</div><div className="w-24 text-right text-xs text-muted">{s.avg>=7?"Strength":s.avg<=4?"Needs support":"Developing"}</div></div>)}</div>
        {(strengths.length > 0 || support.length > 0) && <div className="mt-4 grid gap-3 sm:grid-cols-2 text-sm"><div className="rounded-xl border border-success/20 bg-success/5 p-4"><div className="font-medium text-success">Strengths</div><div className="mt-1 text-muted">{strengths.map(s=>s.code).join(", ") || "—"}</div></div><div className="rounded-xl border border-danger/20 bg-danger/5 p-4"><div className="font-medium text-danger">Needs support</div><div className="mt-1 text-muted">{support.map(s=>s.code).join(", ") || "—"}</div></div></div>}
      </section>}

      <div className="mt-6 space-y-4">
        <h2 className="font-semibold">Exam history</h2>
        {[...rows].reverse().map((r) => (
          <section key={r.exam.id} className="rounded-2xl border border-border bg-surface p-5 shadow-sm print:break-inside-avoid">
            <div className="flex items-center justify-between gap-3"><h3 className="font-semibold">{r.exam.name}</h3><span className="text-sm text-muted">T{r.exam.term.number} {r.exam.term.academicYear.year} · {r.totalPoints} pts {r.delta!=null && <span className={r.delta>0?"text-success":r.delta<0?"text-danger":""}>({r.delta>0?`+${r.delta}`:r.delta})</span>}</span></div>
            <div className="mt-3 flex flex-wrap gap-2">{r.items.map((i: any) => <span key={i.area} className={`rounded-lg border px-2.5 py-1 text-xs ${i.points>=7?"border-success/30 bg-success/5":i.points<=4 && i.graded?"border-danger/30 bg-danger/5":"border-border bg-bg/60"}`}>{i.area}: {i.raw} ({i.grade})</span>)}</div>
          </section>
        ))}
        {!rows.length && !error && <div className="rounded-2xl border border-border bg-surface p-8 text-center text-muted">No exam scores found for this learner.</div>}
      </div>
    </div>
  );
}
