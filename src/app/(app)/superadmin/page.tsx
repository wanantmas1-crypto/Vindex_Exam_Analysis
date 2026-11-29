import Link from "next/link";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getSelectedSchoolIdForSuperadmin } from "@/lib/school-context";
import { selectSchoolAction, clearSchoolSelectionAction } from "./actions";

export const metadata = { title: "Superadmin" };

export default async function SuperadminPage() {
  const session = await getSession();
  if (!session?.isSuperuser) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold">Not allowed</h1>
        <p className="mt-2 text-muted">Only the global superadmin can access this area.</p>
      </div>
    );
  }
  const schools = await db.school.findMany({ orderBy: { id: "asc" } });
  const selectedId = await getSelectedSchoolIdForSuperadmin();
  const selectedSchool = selectedId ? schools.find((s) => s.id === selectedId) : null;
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Platform</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Superadmin</h1>
      <p className="mt-2 text-muted">Manage schools and their first admins.</p>

      <div className="mt-6 rounded-2xl border border-border bg-surface p-4">
        <p className="text-sm font-medium">Active school context</p>
        <p className="mt-1 text-sm text-muted">
          {selectedSchool ? `Working as: ${selectedSchool.name} (ID ${selectedSchool.id})` : "No school selected. Select a school to manage its data in the app."}
        </p>
        <form action={selectSchoolAction} className="mt-3 flex flex-wrap items-end gap-2">
          <div>
            <label className="mb-1 block text-xs text-muted">Select school</label>
            <select name="schoolId" defaultValue={selectedId ?? ""} className="h-10 rounded-xl border border-border bg-bg px-3 text-sm">
              <option value="">— Choose —</option>
              {schools.map((s) => (
                <option key={s.id} value={s.id}>{s.name} (#{s.id})</option>
              ))}
            </select>
          </div>
          <button className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white">Use this school</button>
        </form>
        {selectedSchool && (
          <form action={clearSchoolSelectionAction} className="mt-2">
            <button className="text-sm text-muted underline hover:text-text">Clear selection</button>
          </form>
        )}
      </div>

      <div className="mt-6 flex gap-3">
        <Link href="/superadmin/schools/new" className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
          Create school
        </Link>
      </div>
      <div className="mt-8 overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="bg-bg/60 text-left">
            <tr>
              <th className="px-4 py-3 font-medium">ID</th>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Level</th>
            </tr>
          </thead>
          <tbody>
            {schools.map((s) => (
              <tr key={s.id} className="border-t border-border">
                <td className="px-4 py-3">{s.id}</td>
                <td className="px-4 py-3 font-medium">{s.name}</td>
                <td className="px-4 py-3">{s.knecCode || "—"}</td>
                <td className="px-4 py-3">{s.level}</td>
              </tr>
            ))}
            {schools.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-6 text-muted">No schools yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}