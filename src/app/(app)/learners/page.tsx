import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getEffectiveSchoolId } from "@/lib/school-context";
import { ButtonLink } from "@/components/ui/button";
import { Plus } from "lucide-react";

export const metadata = { title: "Learners" };
export const instant = false;

export default async function LearnersPage() {
  const session = await getSession();
  if (session && session.role !== "admin" && !session.isSuperuser) redirect("/dashboard");
  const schoolId = session ? await getEffectiveSchoolId(session) : null;
  let learners: any[] = []; let error = "";
  if (session?.isSuperuser && !schoolId) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold">Select a school</h1>
        <p className="mt-2 text-muted">Choose a school in <Link className="underline" href="/superadmin">Superadmin</Link> to view learners.</p>
      </div>
    );
  }
  try {
    if (session && schoolId) learners = await db.learner.findMany({ where: { schoolId }, orderBy: [{ surname: "asc" }, { firstName: "asc" }], take: 200 });
  } catch (e: any) { error = e.message; }
  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-sm font-semibold uppercase tracking-wider text-primary">Learners</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Learners</h1><p className="mt-2 text-muted">Manage learner records and enrolments.</p></div>
        <div className="flex flex-wrap gap-2"><a href="/api/exports/learners?format=xlsx" className="inline-flex h-10 items-center rounded-xl border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-alt">Export XLSX</a><a href="/api/exports/learners?format=csv" className="inline-flex h-10 items-center rounded-xl border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-alt">Export CSV</a><ButtonLink href="/learners/import" variant="secondary">Import</ButtonLink><ButtonLink href="/learners/new"><Plus className="h-4 w-4" />Add learner</ButtonLink></div>
      </div>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">Database error: {error}</div>}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
        <table className="w-full min-w-[600px] text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-4 py-3 font-medium">Name</th><th className="px-4 py-3 font-medium">Admission No</th><th className="px-4 py-3 font-medium">Gender</th><th className="px-4 py-3 font-medium">Status</th></tr></thead>
          <tbody>{learners.map((l) => (<tr key={l.id} className="border-t border-border"><td className="px-4 py-3 font-medium"><Link href={`/learners/${l.id}`} className="text-primary hover:underline">{[l.surname, l.firstName, l.lastName].filter(Boolean).join(" ")}</Link></td><td className="px-4 py-3 text-muted">{l.admissionNo}</td><td className="px-4 py-3 text-muted">{l.gender || "—"}</td><td className="px-4 py-3 text-muted capitalize">{l.status}</td></tr>))}
            {!learners.length && !error && <tr><td className="px-4 py-8 text-center text-muted" colSpan={4}>No learners found.</td></tr>}
          </tbody></table>
      </div>
    </div>
  );
}
