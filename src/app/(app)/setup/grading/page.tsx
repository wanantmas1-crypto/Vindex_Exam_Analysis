import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { DEFAULT_BANDS } from "@/lib/cbe/grading";
import { redirect } from "next/navigation";

export const metadata = { title: "Grading Scales" };

async function ensureScheme(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const existing = await db.gradingScheme.findFirst({ where: { schoolId: session.schoolId } });
  if (existing) redirect("/setup/grading");
  const scheme = await db.gradingScheme.create({ data: { schoolId: session.schoolId, name: "School CBE Scheme", effectiveFrom: new Date() } });
  await db.gradeBand.createMany({ data: DEFAULT_BANDS.map(b => ({ schemeId: scheme.id, code: b.code, label: b.label, minPct: b.minPct, maxPct: b.maxPct, points: b.points, descriptor: b.descriptor })) });
  redirect("/setup/grading?saved=1");
}

async function saveBands(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const schemeId = Number(formData.get("schemeId"));
  const scheme = await db.gradingScheme.findFirst({ where: { id: schemeId, schoolId: session.schoolId } });
  if (!scheme) redirect("/setup/grading");
  const codes = formData.getAll("code").map(String);
  for (const code of codes) {
    const minPct = Number(formData.get(`min_${code}`));
    const maxPct = Number(formData.get(`max_${code}`));
    const points = Number(formData.get(`points_${code}`));
    const label = String(formData.get(`label_${code}`) || "").trim();
    const descriptor = String(formData.get(`descriptor_${code}`) || "").trim();
    await db.gradeBand.updateMany({ where: { schemeId, code }, data: { minPct, maxPct, points, label, descriptor } });
  }
  redirect("/setup/grading?saved=1");
}

export default async function GradingPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const session = await getSession();
  const { saved } = await searchParams;
  let scheme: any = null; let error = "";
  try { if (session) scheme = await db.gradingScheme.findFirst({ where: { schoolId: session.schoolId }, include: { bands: { orderBy: { minPct: "desc" } } } }); } catch (e: any) { error = e.message; }
  const bands = scheme?.bands?.length ? scheme.bands : DEFAULT_BANDS;
  return (
    <div className="max-w-5xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Grading Scales</h1>
      <p className="mt-2 text-muted">Default CBE bands are shown below. Create a school scheme to customize.</p>
      {saved && <div className="mt-4 rounded-xl border border-success/20 bg-success/10 p-4 text-sm text-success">Saved.</div>}
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      {!scheme && <form action={ensureScheme} className="mt-4"><button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Create school grading scheme</button></form>}
      <form action={saveBands} className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        {scheme && <input type="hidden" name="schemeId" value={scheme.id} />}
        <table className="w-full text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-3 py-3">Code</th><th className="px-3 py-3">Label</th><th className="px-3 py-3">Min</th><th className="px-3 py-3">Max</th><th className="px-3 py-3">Points</th><th className="px-3 py-3">Descriptor</th></tr></thead>
          <tbody>{bands.map((b:any)=> <tr key={b.code} className="border-t border-border">
            <td className="px-3 py-2 font-medium">{b.code}<input type="hidden" name="code" value={b.code} /></td>
            <td className="px-3 py-2"><input name={`label_${b.code}`} defaultValue={b.label} disabled={!scheme} className="h-9 w-full rounded-lg border border-border bg-bg/40 px-2" /></td>
            <td className="px-3 py-2"><input name={`min_${b.code}`} type="number" defaultValue={b.minPct} disabled={!scheme} className="h-9 w-20 rounded-lg border border-border bg-bg/40 px-2" /></td>
            <td className="px-3 py-2"><input name={`max_${b.code}`} type="number" defaultValue={b.maxPct} disabled={!scheme} className="h-9 w-20 rounded-lg border border-border bg-bg/40 px-2" /></td>
            <td className="px-3 py-2"><input name={`points_${b.code}`} type="number" defaultValue={b.points} disabled={!scheme} className="h-9 w-20 rounded-lg border border-border bg-bg/40 px-2" /></td>
            <td className="px-3 py-2"><input name={`descriptor_${b.code}`} defaultValue={b.descriptor} disabled={!scheme} className="h-9 w-full rounded-lg border border-border bg-bg/40 px-2" /></td>
          </tr>)}</tbody>
        </table>
        {scheme && <div className="border-t border-border p-4"><button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Save grading scheme</button></div>}
      </form>
    </div>
  );
}
