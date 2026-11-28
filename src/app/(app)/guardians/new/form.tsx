"use client";

import { useActionState } from "react";
import { createGuardianAction, type GuardianFormState } from "./actions";

const initial: GuardianFormState = {};

export function NewGuardianForm() {
  const [state, action, pending] = useActionState(createGuardianAction, initial);
  return (
    <form action={action} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
      {state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}
      <div><label className="mb-1.5 block text-sm font-medium">Name</label><input name="name" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.name && <p className="mt-1 text-xs text-danger">{state.fieldErrors.name}</p>}</div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="mb-1.5 block text-sm font-medium">Phone</label><input name="phone" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.phone && <p className="mt-1 text-xs text-danger">{state.fieldErrors.phone}</p>}</div>
        <div><label className="mb-1.5 block text-sm font-medium">Email</label><input name="email" type="email" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.email && <p className="mt-1 text-xs text-danger">{state.fieldErrors.email}</p>}</div>
      </div>
      <div><label className="mb-1.5 block text-sm font-medium">Portal password (optional)</label><input name="password" type="password" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.password && <p className="mt-1 text-xs text-danger">{state.fieldErrors.password}</p>}</div>
      <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Creating..." : "Create guardian"}</button>
    </form>
  );
}
