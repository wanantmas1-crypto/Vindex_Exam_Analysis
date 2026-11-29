"use client";
import { useActionState } from "react";
import { createSchoolAction, type CreateSchoolState } from "./actions";

const init: CreateSchoolState = { ok: false };

export function CreateSchoolForm() {
  const [state, action, pending] = useActionState(createSchoolAction, init);
  return (
    <form action={action} className="mt-6 space-y-5 rounded-2xl border border-border bg-surface p-6 shadow-sm">
      {state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}
      <div>
        <label className="mb-1.5 block text-sm font-medium">School name *</label>
        <input name="schoolName" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />
        {state.fieldErrors?.schoolName && <p className="text-xs text-danger mt-1">{state.fieldErrors.schoolName}</p>}
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium">KNEC / code</label>
        <input name="knecCode" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium">Level</label>
        <select name="level" defaultValue="junior" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm">
          <option value="junior">Junior</option>
          <option value="senior">Senior</option>
        </select>
      </div>
      <hr className="border-border" />
      <p className="text-sm font-semibold">First school admin (optional)</p>
      <p className="text-xs text-muted">If you fill these, an admin account is created for this school.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium">Admin first name</label>
          <input name="adminFirstName" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Admin last name</label>
          <input name="adminLastName" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />
        </div>
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium">Admin email</label>
        <input name="adminEmail" type="email" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />
        {state.fieldErrors?.adminEmail && <p className="text-xs text-danger mt-1">{state.fieldErrors.adminEmail}</p>}
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium">Admin username</label>
        <input name="adminUsername" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />
        {state.fieldErrors?.adminUsername && <p className="text-xs text-danger mt-1">{state.fieldErrors.adminUsername}</p>}
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium">Admin password</label>
        <input name="adminPassword" type="password" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />
        {state.fieldErrors?.adminPassword && <p className="text-xs text-danger mt-1">{state.fieldErrors.adminPassword}</p>}
      </div>
      <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">
        {pending ? "Creating..." : "Create school"}
      </button>
    </form>
  );
}