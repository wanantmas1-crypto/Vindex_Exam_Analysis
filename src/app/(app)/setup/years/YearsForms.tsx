"use client";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createYearAction, createTermAction, type SimpleState } from "./actions";
const init: SimpleState = { ok: false };
function Msg({ state }: { state: SimpleState }) { if (state.error) return <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>; if (state.message) return <div className="rounded-xl border border-success/20 bg-success/10 p-3 text-sm text-success">{state.message}</div>; return null; }
export function YearForm() {
  const router = useRouter(); const [state, action, pending] = useActionState(createYearAction, init);
  useEffect(() => { if (state.ok) router.refresh(); }, [state.ok, router]);
  return <form action={action} className="mt-6 flex flex-wrap gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm"><div className="w-full"><Msg state={state} /></div><div><input name="year" type="number" placeholder="2026" required className="h-10 w-40 rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.year && <p className="text-xs text-danger mt-1">{state.fieldErrors.year}</p>}</div><button disabled={pending} className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-60">{pending?"Saving...":"Add / set current year"}</button></form>;
}
export function TermForm({ years }: { years: any[] }) {
  const router = useRouter(); const [state, action, pending] = useActionState(createTermAction, init);
  useEffect(() => { if (state.ok) router.refresh(); }, [state.ok, router]);
  return <form action={action} className="mt-4 grid gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:grid-cols-5"><div className="sm:col-span-5"><Msg state={state} /></div><select name="academicYearId" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Year</option>{years.map(y=><option key={y.id} value={y.id}>{y.year}</option>)}</select><select name="number" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="1">Term 1</option><option value="2">Term 2</option><option value="3">Term 3</option></select><input name="startDate" type="date" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm" /><div><input name="endDate" type="date" required className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.endDate && <p className="text-xs text-danger mt-1">{state.fieldErrors.endDate}</p>}</div><button disabled={pending} className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-60">{pending?"Saving...":"Add / update term"}</button></form>;
}
