import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ButtonLink } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { ResetGuardianPasswordForm } from "./ResetPasswordForm";

export const metadata = { title: "Guardians" };

export default async function GuardiansPage() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return <div className="max-w-2xl"><h1 className="text-2xl font-bold">Not allowed</h1><p className="mt-2 text-muted">Only school admins can access guardians.</p></div>;
  }
  let guardians: any[] = []; let error = "";
  try { guardians = await db.guardian.findMany({ where: { schoolId: session.schoolId }, orderBy: { name: "asc" }, take: 300 }); } catch (e: any) { error = e.message; }
  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-sm font-semibold uppercase tracking-wider text-primary">Guardians</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Parents / Guardians</h1><p className="mt-2 text-muted">Manage guardian contacts and parent portal access.</p></div>
        <div className="flex flex-wrap gap-2"><a href="/api/exports/guardians?format=xlsx" className="inline-flex h-10 items-center rounded-xl border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-alt">Export XLSX</a><a href="/api/exports/guardians?format=csv" className="inline-flex h-10 items-center rounded-xl border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-alt">Export CSV</a><ButtonLink href="/guardians/import" variant="secondary">Import</ButtonLink><ButtonLink href="/guardians/new"><Plus className="h-4 w-4" />Add guardian</ButtonLink></div>
      </div>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
        <table className="w-full min-w-[900px] text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-4 py-3 font-medium">Name</th><th className="px-4 py-3 font-medium">Phone</th><th className="px-4 py-3 font-medium">Email</th><th className="px-4 py-3 font-medium">Portal</th><th className="px-4 py-3 font-medium">Reset password</th><th className="px-4 py-3 font-medium">Actions</th></tr></thead>
          <tbody>{guardians.map(g => <tr key={g.id} className="border-t border-border"><td className="px-4 py-3 font-medium">{g.name}</td><td className="px-4 py-3 text-muted">{g.phone}</td><td className="px-4 py-3 text-muted">{g.email || "—"}</td><td className="px-4 py-3 text-muted">{g.passwordHash ? "Active" : "Not set"}</td><td className="px-4 py-3"><ResetGuardianPasswordForm guardianId={g.id} /></td><td className="px-4 py-3"><a href={`/guardians/${g.id}/edit`} className="text-primary hover:underline text-sm">Edit</a></td></tr>)}{!guardians.length && !error && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">No guardians found.</td></tr>}</tbody>
        </table>
      </div>
    </div>
  );
}
