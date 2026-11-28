import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

export const metadata = { title: "Parent Home" };
export const instant = false;
const secret = new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret-change-me");

async function getParent() {
  const jar = await cookies();
  const token = jar.get("vx_parent")?.value;
  if (!token) return null;
  try { const { payload } = await jwtVerify(token, secret); return payload as any; } catch { return null; }
}

export default async function ParentHomePage() {
  const parent = await getParent();
  if (!parent) redirect("/parents");
  let guardian: any = null; let releases: any[] = []; let enrolments: any[] = []; let error = "";
  try {
    guardian = await db.guardian.findUnique({ where: { id: parent.gid }, include: { learners: true } });
    if (guardian) {
      const learnerIds = guardian.learners.map((l: any) => l.id);
      releases = await db.resultRelease.findMany({ where: { exam: { schoolId: guardian.schoolId } }, include: { exam: { include: { term: { include: { academicYear: true } } } }, classGroup: true }, orderBy: { releasedAt: "desc" }, take: 50 });
      enrolments = await db.enrolment.findMany({ where: { learnerId: { in: learnerIds } } });
      const classIds = new Set(enrolments.map((e) => e.classGroupId));
      releases = releases.filter((r) => classIds.has(r.classGroupId));
    }
  } catch (e: any) { error = e.message; }

  return (
    <main className="min-h-screen bg-bg px-4 py-10"><div className="mx-auto max-w-5xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Parent Portal</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Welcome, {guardian?.name || "Parent"}</h1>
      <p className="mt-2 text-muted">View released exam results for your linked learners.</p>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm"><h2 className="font-semibold">Your learners</h2><div className="mt-4 space-y-2">{guardian?.learners?.map((l:any)=><div key={l.id} className="rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm">{[l.surname,l.firstName,l.lastName].filter(Boolean).join(" ")} <span className="text-muted">({l.admissionNo})</span></div>)}{!guardian?.learners?.length && <p className="text-sm text-muted">No learners linked.</p>}</div></section>
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm"><h2 className="font-semibold">Released results</h2><div className="mt-4 space-y-2">{releases.flatMap((r:any)=> (guardian?.learners||[]).filter((l:any)=>enrolments.some((e:any)=>e.learnerId===l.id && e.classGroupId===r.classGroupId)).map((l:any)=> <a key={`${r.id}-${l.id}`} href={`/parents/result/${r.examId}/${l.id}`} className="block rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm hover:bg-surface-alt"><div className="font-medium">{r.exam.name} — {[l.surname,l.firstName].filter(Boolean).join(" ")}</div><div className="text-muted">T{r.exam.term.number} {r.exam.term.academicYear.year} · Grade {r.classGroup.grade} {r.classGroup.stream}</div></a>))}{!releases.length && <p className="text-sm text-muted">No released results yet.</p>}</div></section>
      </div>
    </div></main>
  );
}
