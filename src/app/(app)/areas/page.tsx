import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ButtonLink } from "@/components/ui/button";
import { Plus } from "lucide-react";

export const metadata = { title: "Learning Areas" };
export const instant = false;

export default async function AreasPage() {
  const session = await getSession();
  if (session && session.role !== "admin" && !session.isSuperuser) redirect("/dashboard");
  let areas: any[] = []; let error = "";
  try {
    if (session) areas = await db.learningArea.findMany({ where: { schoolId: session.schoolId }, include: { pathway: true, headTeacher: true }, orderBy: [{ name: "asc" }], take: 300 });
  } catch (e: any) { error = e.message; }
  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Learning Areas</h1><p className="mt-2 text-muted">Manage learning areas and pathway assignments.</p></div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/import/templates/areas?format=xlsx" className="inline-flex h-10 items-center rounded-xl border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-alt">Download template</a>
          <ButtonLink href="/areas/import" variant="secondary">Import</ButtonLink>
          <ButtonLink href="/areas/new"><Plus className="h-4 w-4" />Add area</ButtonLink>
        </div>
      </div>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">Database error: {error}</div>}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
        <table className="w-full min-w-[700px] text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-4 py-3 font-medium">Code</th><th className="px-4 py-3 font-medium">Name</th><th className="px-4 py-3 font-medium">Pathway</th><th className="px-4 py-3 font-medium">Counts for total</th><th className="px-4 py-3 font-medium">Actions</th></tr></thead>
          <tbody>{areas.map((a: any) => (<tr key={a.id} className="border-t border-border"><td className="px-4 py-3 font-medium">{a.code}</td><td className="px-4 py-3">{a.name}</td><td className="px-4 py-3 text-muted">{a.pathway?.name || "—"}</td><td className="px-4 py-3 text-muted">{a.countsForTotal ? "Yes" : "No"}</td><td className="px-4 py-3"><a href={`/areas/${a.id}`} className="text-primary hover:underline text-sm">Edit</a></td></tr>))}
            {!areas.length && !error && <tr><td className="px-4 py-8 text-center text-muted" colSpan={5}>No learning areas found.</td></tr>}
          </tbody></table>
      </div>
    </div>
  );
}
