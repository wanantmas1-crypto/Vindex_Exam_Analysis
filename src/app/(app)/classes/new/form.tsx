"use client";

import { useActionState } from "react";
import { createClassAction, type ClassFormState } from "./actions";

const initial: ClassFormState = {};

export function NewClassForm({ years }: { years: { id: number; year: number }[] }) {
  const [state, action, pending] = useActionState(createClassAction, initial);
  return (
    <form action={action} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
      {state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}
      <div><label className="mb-1.5 block text-sm font-medium">Academic year</label><select name="academicYearId" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Select year</option>{years.map((y) => <option key={y.id} value={y.id}>{y.year}</option>)}</select>{state.fieldErrors?.academicYearId && <p className="mt-1 text-xs text-danger">{state.fieldErrors.academicYearId}</p>}</div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="mb-1.5 block text-sm font-medium">Grade</label><input name="grade" type="number" min={1} required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.grade && <p className="mt-1 text-xs text-danger">{state.fieldErrors.grade}</p>}</div>
        <div><label className="mb-1.5 block text-sm font-medium">Stream</label><input name="stream" required placeholder="East" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.stream && <p className="mt-1 text-xs text-danger">{state.fieldErrors.stream}</p>}</div>
      </div>
      <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Creating..." : "Create class"}</button>
    </form>
  );
}
