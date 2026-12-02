import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { YearForm, TermForm, EditYearDatesForm } from "./YearsForms";
import { promoteLearnersAction } from "./actions";

export const metadata = { title: "Academic Years & Terms" };

export default async function YearsPage() {
  const session = await getSession();
  let years: any[] = []; let error = "";
  try { if (session) years = await db.academicYear.findMany({ where: { schoolId: session.schoolId }, include: { terms: { orderBy: { number: "asc" } } }, orderBy: { year: "desc" } }); } catch (e: any) { error = e.message; }
  return (
    <div className="max-w-4xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Academic years & terms</h1>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <YearForm />
      <TermForm years={years} />
      <div className="mt-6 rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <h2 className="font-semibold">Promote learners (end of year)</h2>
        <p className="mt-1 text-sm text-muted">Only available after the current academic year end date has passed. Grade 7→8, Grade 8→9 (same stream, if next year class exists). Grade 9 learners are marked as graduated.</p>
        <form action={async () => { "use server"; await promoteLearnersAction({ ok: false }, new FormData()); }} className="mt-3">
          <button className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:opacity-90">Promote learners now</button>
        </form>
      </div>
      <div className="mt-6 space-y-4">{years.map((y:any)=>(
        <div key={y.id} className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between"><h2 className="font-semibold">{y.year} {y.isCurrent && <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">Current</span>}</h2></div>
          <p className="mt-1 text-xs text-muted">Year dates: {y.startDate ? new Date(y.startDate).toLocaleDateString("en-GB") : "—"} to {y.endDate ? new Date(y.endDate).toLocaleDateString("en-GB") : "—"}</p>
          <EditYearDatesForm year={y} />
          <div className="mt-3 flex flex-wrap gap-2">{y.terms.map((t:any)=><span key={t.id} className="rounded-full border border-border bg-bg/40 px-3 py-1 text-xs text-muted">Term {t.number}: {new Date(t.startDate).toLocaleDateString("en-GB")} - {new Date(t.endDate).toLocaleDateString("en-GB")}</span>)}{!y.terms.length && <span className="text-sm text-muted">No terms added yet.</span>}</div>
        </div>
      ))}</div>
    </div>
  );
}
