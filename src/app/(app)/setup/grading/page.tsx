import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { DEFAULT_BANDS } from "@/lib/cbe/grading";

export const metadata = { title: "Grading Scales" };

export default async function GradingPage() {
  const session = await getSession();
  let schemes: any[] = []; let error = "";
  try { if (session) schemes = await db.gradingScheme.findMany({ where: { OR: [{ schoolId: session.schoolId }, { schoolId: null }] }, include: { bands: { orderBy: { minPct: "desc" } } }, orderBy: { effectiveFrom: "desc" } }); } catch (e: any) { error = e.message; }
  const bands = schemes[0]?.bands?.length ? schemes[0].bands : DEFAULT_BANDS;
  return (
    <div className="max-w-4xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Grading Scales</h1>
      <p className="mt-2 text-muted">Default CBE bands are used when no custom scheme is configured.</p>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"><table className="w-full text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-4 py-3">Code</th><th className="px-4 py-3">Label</th><th className="px-4 py-3">Range</th><th className="px-4 py-3">Points</th><th className="px-4 py-3">Descriptor</th></tr></thead><tbody>{bands.map((b:any)=><tr key={b.code} className="border-t border-border"><td className="px-4 py-3 font-medium">{b.code}</td><td className="px-4 py-3">{b.label}</td><td className="px-4 py-3 text-muted">{b.minPct}-{b.maxPct}%</td><td className="px-4 py-3 text-muted">{b.points}</td><td className="px-4 py-3 text-muted">{b.descriptor}</td></tr>)}</tbody></table></div>
    </div>
  );
}
