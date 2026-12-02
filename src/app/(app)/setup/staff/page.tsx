import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getEffectiveSchoolId } from "@/lib/school-context";
import { AddStaffForm, AddStaffInviteForm, ResetStaffPasswordForm, ToggleStaffButton } from "./StaffForms";
import { CopyInviteLink } from "./CopyInviteLink";
import Link from "next/link";

export const metadata = { title: "Staff" };

export default async function StaffPage() {
  const session = await getSession();
  const schoolId = session ? await getEffectiveSchoolId(session) : null;
  let staff: any[] = [];
  let invites: any[] = [];
  let error = "";
  try {
    if (session && schoolId) {
      staff = await db.staffProfile.findMany({
        where: { schoolId },
        include: { user: true },
        orderBy: { user: { firstName: "asc" } },
      });
      invites = await db.staffInvite.findMany({
        where: { schoolId, acceptedAt: null },
        orderBy: { createdAt: "desc" },
      });
    }
  } catch (e: any) {
    error = e?.message || "Failed to load staff.";
  }
  if (session?.isSuperuser && !schoolId) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold">Select a school</h1>
        <p className="mt-2 text-muted">Choose a school in <Link className="underline" href="/superadmin">Superadmin</Link> to manage staff.</p>
      </div>
    );
  }
  return (
    <div className="max-w-6xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Staff</h1>
      <p className="mt-2 text-sm text-muted">Manage staff accounts, roles, approval, and password resets.</p>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}

      <AddStaffInviteForm />
      <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
        <div className="border-b border-border bg-bg/60 px-4 py-3 text-sm font-medium">Pending invites (not yet signed in)</div>
        <table className="w-full min-w-[700px] text-sm">
          <thead className="bg-bg/60 text-left text-muted">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Invite link</th>
            </tr>
          </thead>
          <tbody>
            {invites.map((inv) => (
              <tr key={inv.id} className="border-t border-border">
                <td className="px-4 py-3 font-medium">{inv.firstName} {inv.lastName}</td>
                <td className="px-4 py-3 text-muted">{inv.email}</td>
                <td className="px-4 py-3 text-muted capitalize">{inv.role}</td>
                <td className="px-4 py-3 text-xs text-muted">
                  {inv.token ? <CopyInviteLink path={`/invite/accept?token=${inv.token}`} /> : "—"}
                </td>
              </tr>
            ))}
            {!invites.length && (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-muted">No pending invites.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <AddStaffForm />
      <ResetStaffPasswordForm />

      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="bg-bg/60 text-left text-muted">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.id} className="border-t border-border">
                <td className="px-4 py-3 font-medium">{s.user.firstName} {s.user.lastName}</td>
                <td className="px-4 py-3 text-muted">{s.user.email}</td>
                <td className="px-4 py-3 text-muted capitalize">{s.role}</td>
                <td className="px-4 py-3 text-muted">{s.isApproved ? "Approved" : "Pending"} · {s.user.isActive ? "Active" : "Disabled"}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <ToggleStaffButton profileId={s.id} field="approved" label={s.isApproved ? "Unapprove" : "Approve"} />
                    <ToggleStaffButton profileId={s.id} field="active" label={s.user.isActive ? "Disable" : "Enable"} />
                  </div>
                </td>
              </tr>
            ))}
            {!staff.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">No staff found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}