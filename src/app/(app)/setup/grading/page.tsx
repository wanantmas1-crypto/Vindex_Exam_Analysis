import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { EnsureSchemeForm, BandsForm } from "./GradingForms";

export const metadata = { title: "Grading Scales" };

export default async function GradingPage() {
  const session = await getSession();
  let scheme: any = null; let error = "";
  try { if (session) scheme = await db.gradingScheme.findFirst({ where: { schoolId: session.schoolId }, include: { bands: { orderBy: { minPct: "desc" } } } }); } catch (e: any) { error = e.message; }
  return (
    <div className="max-w-4xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Grading scales</h1>
      <p className="mt-2 text-muted">CBE bands used for performance levels across exams and reports.</p>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      {!scheme && <EnsureSchemeForm />}
      {scheme && <BandsForm scheme={scheme} />}
    </div>
  );
}
