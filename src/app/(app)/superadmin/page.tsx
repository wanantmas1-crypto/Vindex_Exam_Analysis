import Link from "next/link";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getSelectedSchoolIdForSuperadmin } from "@/lib/school-context";
import { selectSchoolAction, clearSchoolSelectionAction, toggleFreezeSchoolAction, deleteSchoolAction } from "./actions";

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
  const schools = await db.school.findMany({
    orderBy: { id: "asc" },
    include: { _count: { select: { learners: true, staffProfiles: true } } },
  });
  const totalLearners = schools.reduce((a, s) => a + s._count.learners, 0);
  const totalStaff = schools.reduce((a, s) => a + s._count.staffProfiles, 0);
  const selectedId = await getSelectedSchoolIdForSuperadmin();
  const selectedSchool = selectedId ? schools.find((s) => s.id === selectedId) : null;
  const auditLogs = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 });
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Platform</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Superadmin Console</h1>
      <p className="mt-2 text-muted">Manage all schools, monitor usage, and review activity.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Schools</p>
          <p className="mt-2 text-3xl font-bold">{schools.length}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Total learners</p>
          <p className="mt-2 text-3xl font-bold">{totalLearners}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Total staff</p>
          <p className="mt-2 text-3xl font-bold">{totalStaff}</p>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <p className="text-sm font-medium">Active school context</p>
        <p className="mt-1 text-sm text-muted">
          {selectedSchool ? `Working as: ${selectedSchool.name} (ID ${selectedSchool.id})${selectedSchool.isFrozen ? " — FROZEN" : ""}` : "No school selected. Select a school to manage its data in the app."}
        </p>
        <form action={selectSchoolAction} className="mt-3 flex flex-wrap items-end gap-2">
          <div>
            <label className="mb-1 block text-xs text-muted">Select school</label>
            <select name="schoolId" defaultValue={selectedId ?? ""} className="h-10 rounded-xl border border-border bg-bg px-3 text-sm">
              <option value="">— Choose —</option>
              {schools.map((s) => (
                <option key={s.id} value={s.id}>{s.name} (#{s.id}){s.isFrozen ? " [FROZEN]" : ""}</option>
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

      <h2 className="mt-8 text-xl font-semibold">All schools</h2>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="bg-bg/60 text-left">
            <tr>
              <th className="px-4 py-3 font-medium">ID</th>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Learners</th>
              <th className="px-4 py-3 font-medium">Staff</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {schools.map((s) => (
              <tr key={s.id} className="border-t border-border">
                <td className="px-4 py-3">{s.id}</td>
                <td className="px-4 py-3 font-medium">{s.name}</td>
                <td className="px-4 py-3">{s.knecCode || "—"}</td>
                <td className="px-4 py-3">{s._count.learners}</td>
                <td className="px-4 py-3">{s._count.staffProfiles}</td>
                <td className="px-4 py-3">{s.isFrozen ? <span className="text-red-600 font-medium">Frozen</span> : "Active"}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <form action={toggleFreezeSchoolAction}>
                      <input type="hidden" name="schoolId" value={s.id} />
                      <button className="rounded-lg border border-border px-2 py-1 text-xs hover:bg-bg">{s.isFrozen ? "Unfreeze" : "Freeze"}</button>
                    </form>
                    <form action={deleteSchoolAction}>
                      <input type="hidden" name="schoolId" value={s.id} />
                      <button className="rounded-lg border border-red-300 text-red-600 px-2 py-1 text-xs hover:bg-red-50">Delete</button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {schools.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-6 text-muted">No schools yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 text-xl font-semibold">Recent audit logs</h2>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="bg-bg/60 text-left">
            <tr>
              <th className="px-4 py-3 font-medium">Time</th>
              <th className="px-4 py-3 font-medium">Action</th>
              <th className="px-4 py-3 font-medium">Entity</th>
              <th className="px-4 py-3 font-medium">School ID</th>
            </tr>
          </thead>
          <tbody>
            {auditLogs.map((log) => (
              <tr key={log.id} className="border-t border-border">
                <td className="px-4 py-3 text-muted">{new Date(log.createdAt).toLocaleString()}</td>
                <td className="px-4 py-3">{log.action}</td>
                <td className="px-4 py-3 text-muted">{log.entity} {log.entityId}</td>
                <td className="px-4 py-3 text-muted">{log.schoolId ?? "—"}</td>
              </tr>
            ))}
            {!auditLogs.length && (
              <tr><td colSpan={4} className="px-4 py-6 text-muted">No audit logs yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}