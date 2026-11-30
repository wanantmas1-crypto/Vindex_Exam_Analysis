import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const metadata = { title: "Analysis" };

export default async function AnalysisPage() {
  const session = await getSession();
  if (session && session.role !== "admin" && !session.isSuperuser) redirect("/dashboard");
  let exams: any[] = []; let error = "";
  try {
    if (session) exams = await db.exam.findMany({ where: { schoolId: session.schoolId }, include: { term: { include: { academicYear: true } } }, orderBy: { createdAt: "desc" }, take: 50 });
  } catch (e: any) { error = e.message; }
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Analysis</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Exam analysis</h1>
      <p className="mt-2 text-muted">Select an exam to view class sheets, distributions, rankings, and comparisons.</p>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">Database error: {error}</div>}
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {exams.map((exam) => (
          <Link key={exam.id} href={`/exams/${exam.id}`} className="rounded-2xl border border-border bg-surface p-5 shadow-sm hover:shadow-[var(--shadow)]">
            <div className="text-sm text-muted">T{exam.term?.number} {exam.term?.academicYear?.year} · <span className="capitalize">{exam.kind}</span></div>
            <div className="mt-1 font-semibold">{exam.name}</div>
            <div className="mt-3 text-sm text-primary font-medium">Open analysis →</div>
          </Link>
        ))}
        {!exams.length && !error && <div className="rounded-2xl border border-border bg-surface p-8 text-center text-muted">No exams available for analysis.</div>}
      </div>
    </div>
  );
}
