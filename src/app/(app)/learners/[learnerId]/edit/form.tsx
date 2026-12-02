"use client";
import { useActionState } from "react";
import { updateLearnerAction, type LearnerFormState } from "./actions";

const initial: LearnerFormState = {};

export function EditLearnerForm({ learner }: { learner: any }) {
  const [state, action, pending] = useActionState(updateLearnerAction, initial);
  return (
    <form action={action} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
      <input type="hidden" name="id" value={learner.id} />
      {state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}
      {state.ok && <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">Saved successfully.</div>}
      <div><label className="mb-1.5 block text-sm font-medium">Admission number</label><input name="admissionNo" required defaultValue={learner.admissionNo} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.admissionNo && <p className="mt-1 text-xs text-danger">{state.fieldErrors.admissionNo}</p>}</div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="mb-1.5 block text-sm font-medium">First name</label><input name="firstName" required defaultValue={learner.firstName} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.firstName && <p className="mt-1 text-xs text-danger">{state.fieldErrors.firstName}</p>}</div>
        <div><label className="mb-1.5 block text-sm font-medium">Surname</label><input name="surname" defaultValue={learner.surname} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="mb-1.5 block text-sm font-medium">Last name</label><input name="lastName" defaultValue={learner.lastName} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Gender</label><select name="gender" defaultValue={learner.gender || ""} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">-</option><option value="M">Male</option><option value="F">Female</option></select></div>
      </div>
      <div><label className="mb-1.5 block text-sm font-medium">Status</label><select name="status" defaultValue={learner.status || "active"} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="active">Active</option><option value="transferred">Transferred</option><option value="suspended">Suspended</option><option value="graduated">Graduated</option><option value="withdrawn">Withdrawn</option></select></div>
      <div className="border-t border-border pt-4 mt-4">
        <p className="text-sm font-semibold mb-3">Parent/Guardian</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="mb-1.5 block text-sm font-medium">Guardian name</label><input name="guardianName" defaultValue={learner.guardianName} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
          <div><label className="mb-1.5 block text-sm font-medium">Guardian phone</label><input name="guardianPhone" defaultValue={learner.guardianPhone} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 mt-4">
          <div><label className="mb-1.5 block text-sm font-medium">Relationship</label><input name="guardianRelationship" defaultValue={learner.guardianRelationship} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
          <div><label className="mb-1.5 block text-sm font-medium">Guardian email</label><input name="guardianEmail" type="email" defaultValue={learner.guardianEmail} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        </div>
      </div>
      <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Saving..." : "Save changes"}</button>
    </form>
  );
}
