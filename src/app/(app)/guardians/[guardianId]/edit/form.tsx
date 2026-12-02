"use client";
import { useActionState } from "react";
import { updateGuardianAction, deleteGuardianAction, type GuardianFormState } from "./actions";

const initial: GuardianFormState = {};

export function EditGuardianForm({ guardian }: { guardian: any }) {
  const [state, action, pending] = useActionState(updateGuardianAction, initial);
  return (
    <div className="mt-6 space-y-6">
      <form action={action} className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <input type="hidden" name="id" value={guardian.id} />
        {state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}
        {state.ok && <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">Saved successfully.</div>}
        <div><label className="mb-1.5 block text-sm font-medium">Name</label><input name="name" required defaultValue={guardian.name} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Phone</label><input name="phone" required defaultValue={guardian.phone} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Email (optional)</label><input name="email" type="email" defaultValue={guardian.email} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Relationship</label><input name="relationship" defaultValue={guardian.relationship} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Saving..." : "Save changes"}</button>
      </form>
      <form action={deleteGuardianAction} className="rounded-2xl border border-danger/30 bg-danger/5 p-6">
        <input type="hidden" name="id" value={guardian.id} />
        <p className="text-sm text-muted mb-3">Delete this guardian record. This cannot be undone.</p>
        <button className="h-10 rounded-xl border border-danger/30 px-4 text-sm font-semibold text-danger hover:bg-danger/10">Delete guardian</button>
      </form>
    </div>
  );
}
