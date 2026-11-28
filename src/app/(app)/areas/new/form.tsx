"use client";

import { useActionState } from "react";
import { createAreaAction, type AreaFormState } from "./actions";

const initial: AreaFormState = {};

export function NewAreaForm() {
  const [state, action, pending] = useActionState(createAreaAction, initial);
  return (
    <form action={action} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
      {state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}
      <div><label className="mb-1.5 block text-sm font-medium">Code</label><input name="code" required placeholder="MATH" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm uppercase" />{state.fieldErrors?.code && <p className="mt-1 text-xs text-danger">{state.fieldErrors.code}</p>}</div>
      <div><label className="mb-1.5 block text-sm font-medium">Name</label><input name="name" required placeholder="Mathematics" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.name && <p className="mt-1 text-xs text-danger">{state.fieldErrors.name}</p>}</div>
      <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Creating..." : "Create learning area"}</button>
    </form>
  );
}
