import Link from "next/link";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ButtonLink } from "@/components/ui/button";
import { Plus } from "lucide-react";

export const metadata = { title: "Guardians" };

export default async function GuardiansPage() {
  const session = await getSession();
  let guardians: any[] = []; let error = "";
  try { if (session) guardians = await db.guardian.findMany({ where: { schoolId: session.schoolId }, orderBy: { name: "asc" }, take: 300 }); } catch (e: any) { error = e.message; }
  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-sm font-semibold uppercase tracking-wider text-primary">Guardians</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Parents / Guardians</h1><p className="mt-2 text-muted">Manage guardian contacts and parent portal access.</p></div>
        <div className="flex gap-2"><ButtonLink href="/guardians/import" variant="secondary">Import CSV</ButtonLink><ButtonLink href="/guardians/new"><Plus className="h-4 w-4" />Add guardian</ButtonLink></div>
      </div>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        <table className="w-full text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-4 py-3 font-medium">Name</th><th className="px-4 py-3 font-medium">Phone</th><th className="px-4 py-3 font-medium">Email</th><th className="px-4 py-3 font-medium">Portal</th></tr></thead>
          <tbody>{guardians.map(g => <tr key={g.id} className="border-t border-border"><td className="px-4 py-3 font-medium">{g.name}</td><td className="px-4 py-3 text-muted">{g.phone}</td><td className="px-4 py-3 text-muted">{g.email || "—"}</td><td className="px-4 py-3 text-muted">{g.passwordHash ? "Active" : "Not set"}</td></tr>)}{!guardians.length && !error && <tr><td colSpan={4} className="px-4 py-8 text-center text-muted">No guardians found.</td></tr>}</tbody>
        </table>
      </div>
    </div>
  );
}
