"use client";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createYearAction, createTermAction, type SimpleState } from "./actions";
const init: SimpleState = { ok: false };
function Msg({ state }: { state: SimpleState }) { if (state.error) return <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>; if (state.message) return <div className="rounded-xl border border-success/20 bg-success/10 p-3 text-sm text-success">{state.message}</div>; return null; }
export function YearForm() {
  const router = useRouter(); const [state, action, pending] = useActionState(createYearAction, init);
  useEffect(() => { if (state.ok) router.refresh(); }, [state.ok, router]);
  return (
    <form action={action} className="mt-6 grid gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:grid-cols-4">
      <div className="sm:col-span-4"><Msg state={state} /></div>
      <div><label className="mb-1 block text-xs text-muted">Year</label><input name="year" type="number" placeholder="2026" required className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.year && <p className="text-xs text-danger mt-1">{state.fieldErrors.year}</p>}</div>
      <div><label className="mb-1 block text-xs text-muted">Year start date</label><input name="startDate" type="date" className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
      <div><label className="mb-1 block text-xs text-muted">Year end date</label><input name="endDate" type="date" className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
      <div className="flex items-end"><button disabled={pending} className="h-10 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-60">{pending?"Saving...":"Add / set current year"}</button></div>
    </form>
  );
}
export function TermForm({ years }: { years: any[] }) {
  const router = useRouter(); const [state, action, pending] = useActionState(createTermAction, init);
  useEffect(() => { if (state.ok) router.refresh(); }, [state.ok, router]);
  return (
    <form action={action} className="mt-4 grid gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:grid-cols-6">
      <div className="sm:col-span-6"><Msg state={state} /></div>
      <div><label className="mb-1 block text-xs text-muted">Academic year</label><select name="academicYearId" required className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Year</option>{years.map(y=><option key={y.id} value={y.id}>{y.year}</option>)}</select></div>
      <div><label className="mb-1 block text-xs text-muted">Term</label><select name="number" required className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="1">Term 1</option><option value="2">Term 2</option><option value="3">Term 3</option></select></div>
      <div><label className="mb-1 block text-xs text-muted">Term start (dd/mm/yyyy)</label><input name="startDate" type="date" required className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
      <div><label className="mb-1 block text-xs text-muted">Term end (dd/mm/yyyy)</label><input name="endDate" type="date" required className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.endDate && <p className="text-xs text-danger mt-1">{state.fieldErrors.endDate}</p>}</div>
      <div className="flex items-end sm:col-span-2"><button disabled={pending} className="h-10 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-60">{pending?"Saving...":"Add / update term"}</button></div>
    </form>
  );
}
