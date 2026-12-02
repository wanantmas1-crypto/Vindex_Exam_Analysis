import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getEffectiveSchoolId } from "@/lib/school-context";
import { ButtonLink } from "@/components/ui/button";
import { Plus } from "lucide-react";

export const metadata = { title: "Classes" };
export const instant = false;

export default async function ClassesPage() {
  const session = await getSession();
  if (session && session.role !== "admin" && !session.isSuperuser) redirect("/dashboard");
  const schoolId = session ? await getEffectiveSchoolId(session) : null;
  let classes: any[] = []; let error = "";
  if (session?.isSuperuser && !schoolId) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold">Select a school</h1>
        <p className="mt-2 text-muted">Choose a school in <Link className="underline" href="/superadmin">Superadmin</Link> to view classes.</p>
      </div>
    );
  }
  try {
    if (session && schoolId) classes = await db.classGroup.findMany({ where: { schoolId }, include: { academicYear: true, classTeacher: true, _count: { select: { enrolments: true } } }, orderBy: [{ grade: "asc" }, { stream: "asc" }], take: 200 });
  } catch (e: any) { error = e.message; }
  const byGrade = new Map<number, any[]>();
  for (const c of classes) {
    const g = Number(c.grade);
    if (!byGrade.has(g)) byGrade.set(g, []);
    byGrade.get(g)!.push(c);
  }
  const grades = [...byGrade.keys()].sort((a,b)=>a-b);
  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-sm font-semibold uppercase tracking-wider text-primary">Classes</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Classes / Streams</h1><p className="mt-2 text-muted">Manage class groups, streams, and class teachers. Click a grade to expand streams.</p></div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/import/templates/classes?format=xlsx" className="inline-flex h-10 items-center rounded-xl border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-alt">Download template</a>
          <ButtonLink href="/classes/import" variant="secondary">Import</ButtonLink>
          <ButtonLink href="/classes/new"><Plus className="h-4 w-4" />Add class</ButtonLink>
        </div>
      </div>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">Database error: {error}</div>}
      <div className="mt-6 space-y-3">
        {grades.map(g => (
          <details key={g} className="rounded-2xl border border-border bg-surface shadow-sm" open>
            <summary className="cursor-pointer px-4 py-3 font-semibold hover:bg-surface-alt rounded-2xl">Grade {g} ({byGrade.get(g)!.length} stream{byGrade.get(g)!.length !== 1 ? "s" : ""})</summary>
            <div className="overflow-x-auto px-4 pb-4">
              <table className="w-full min-w-[600px] text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-4 py-3 font-medium">Class</th><th className="px-4 py-3 font-medium">Year</th><th className="px-4 py-3 font-medium">Teacher</th><th className="px-4 py-3 font-medium">Learners</th></tr></thead>
                <tbody>{byGrade.get(g)!.map((c: any) => (<tr key={c.id} className="border-t border-border"><td className="px-4 py-3 font-medium"><Link href={`/classes/${c.id}`} className="text-primary hover:underline">Grade {c.grade} {c.stream}</Link></td><td className="px-4 py-3 text-muted">{c.academicYear?.year}</td><td className="px-4 py-3 text-muted">{c.classTeacher ? `${c.classTeacher.firstName} ${c.classTeacher.lastName}`.trim() : "—"}</td><td className="px-4 py-3 text-muted">{c._count.enrolments}</td></tr>))}</tbody></table>
            </div>
          </details>
        ))}
        {!classes.length && !error && <div className="rounded-2xl border border-border bg-surface p-8 text-center text-muted">No classes found.</div>}
      </div>
    </div>
  );
}
