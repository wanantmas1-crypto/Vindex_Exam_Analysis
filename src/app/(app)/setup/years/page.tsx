import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "Academic Years & Terms" };

async function createYear(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const year = Number(formData.get("year"));
  if (!year) return;
  await db.academicYear.upsert({ where: { schoolId_year: { schoolId: session.schoolId, year } }, update: {}, create: { schoolId: session.schoolId, year, isCurrent: true } });
  await db.academicYear.updateMany({ where: { schoolId: session.schoolId, year: { not: year } }, data: { isCurrent: false } });
  redirect("/setup/years");
}

async function createTerm(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const academicYearId = Number(formData.get("academicYearId"));
  const number = Number(formData.get("number"));
  const startDate = String(formData.get("startDate"));
  const endDate = String(formData.get("endDate"));
  if (!academicYearId || !number || !startDate || !endDate) return;
  await db.term.upsert({
    where: { academicYearId_number: { academicYearId, number } },
    update: { startDate: new Date(startDate), endDate: new Date(endDate) },
    create: { academicYearId, number, startDate: new Date(startDate), endDate: new Date(endDate) },
  });
  redirect("/setup/years");
}

export default async function YearsPage() {
  const session = await getSession();
  let years: any[] = []; let error = "";
  try { if (session) years = await db.academicYear.findMany({ where: { schoolId: session.schoolId }, include: { terms: { orderBy: { number: "asc" } } }, orderBy: { year: "desc" } }); } catch (e: any) { error = e.message; }
  return (
    <div className="max-w-4xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Academic Years & Terms</h1>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <form action={createYear} className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-4">
          <h2 className="font-semibold">Add academic year</h2>
          <input name="year" type="number" required defaultValue={new Date().getFullYear()} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />
          <button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Save year</button>
        </form>
        <form action={createTerm} className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-4">
          <h2 className="font-semibold">Add/update term</h2>
          <select name="academicYearId" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Academic year</option>{years.map(y=><option key={y.id} value={y.id}>{y.year}{y.isCurrent?" (current)":""}</option>)}</select>
          <select name="number" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="1">Term 1</option><option value="2">Term 2</option><option value="3">Term 3</option></select>
          <input name="startDate" type="date" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />
          <input name="endDate" type="date" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />
          <button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Save term</button>
        </form>
      </div>
      <div className="mt-6 rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <h2 className="font-semibold">Existing years</h2>
        <div className="mt-4 space-y-3">{years.map(y => <div key={y.id} className="rounded-xl border border-border bg-bg/40 p-4"><div className="font-medium">{y.year} {y.isCurrent && <span className="text-xs text-primary">(current)</span>}</div><div className="mt-1 flex flex-wrap gap-2 text-sm">{y.terms.length ? y.terms.map((t:any)=><a key={t.id} href={`/terms/${t.id}/analysis`} className="text-primary hover:underline">T{t.number} analysis</a>) : <span className="text-muted">No terms</span>}</div></div>)}{!years.length && <p className="text-sm text-muted">No academic years yet.</p>}</div>
      </div>
    </div>
  );
}
