"use client";

import { useActionState } from "react";
import { createLearnerAction, type LearnerFormState } from "./actions";

const initial: LearnerFormState = {};

export function NewLearnerForm() {
  const [state, action, pending] = useActionState(createLearnerAction, initial);
  return (
    <form action={action} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
      {state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}
      <div><label className="mb-1.5 block text-sm font-medium">Admission number</label><input name="admissionNo" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.admissionNo && <p className="mt-1 text-xs text-danger">{state.fieldErrors.admissionNo}</p>}</div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="mb-1.5 block text-sm font-medium">First name</label><input name="firstName" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.firstName && <p className="mt-1 text-xs text-danger">{state.fieldErrors.firstName}</p>}</div>
        <div><label className="mb-1.5 block text-sm font-medium">Surname</label><input name="surname" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="mb-1.5 block text-sm font-medium">Last name</label><input name="lastName" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Gender</label><select name="gender" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">—</option><option value="M">Male</option><option value="F">Female</option></select>{state.fieldErrors?.gender && <p className="mt-1 text-xs text-danger">{state.fieldErrors.gender}</p>}</div>
      </div>
      <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Creating..." : "Create learner"}</button>
    </form>
  );
}
