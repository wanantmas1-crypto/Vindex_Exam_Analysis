"use client";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ensureSchemeAction, saveBandsAction, type SimpleState } from "./actions";
const init: SimpleState = { ok: false };
export function EnsureSchemeForm() {
  const router = useRouter(); const [state, action, pending] = useActionState(ensureSchemeAction, init);
  useEffect(()=>{if(state.ok)router.refresh();},[state.ok,router]);
  return <form action={action} className="mt-6"><div>{state.error && <div className="mb-3 rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}{state.message && <div className="mb-3 rounded-xl border border-success/20 bg-success/10 p-3 text-sm text-success">{state.message}</div>}</div><button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending?"Creating...":"Create default CBE scheme"}</button></form>;
}
export function BandsForm({ scheme }: { scheme: any }) {
  const router = useRouter(); const [state, action, pending] = useActionState(saveBandsAction, init);
  useEffect(()=>{if(state.ok)router.refresh();},[state.ok,router]);
  return <form action={action} className="mt-6 space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-sm">
    <input type="hidden" name="schemeId" value={scheme.id} />
    {state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}
    {state.message && <div className="rounded-xl border border-success/20 bg-success/10 p-3 text-sm text-success">{state.message}</div>}
    <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-2 py-2">Code</th><th className="px-2 py-2">Label</th><th className="px-2 py-2">Min %</th><th className="px-2 py-2">Max %</th><th className="px-2 py-2">Points</th></tr></thead><tbody>{scheme.bands.map((b:any)=><tr key={b.id} className="border-t border-border"><td className="px-2 py-2"><input type="hidden" name="bandId" value={b.id} /><input name={`code_${b.id}`} defaultValue={b.code} className="h-9 w-20 rounded-lg border border-border bg-bg/40 px-2" /></td><td className="px-2 py-2"><input name={`label_${b.id}`} defaultValue={b.label} className="h-9 w-full rounded-lg border border-border bg-bg/40 px-2" /></td><td className="px-2 py-2"><input name={`min_${b.id}`} type="number" defaultValue={b.minPct} className="h-9 w-20 rounded-lg border border-border bg-bg/40 px-2" /></td><td className="px-2 py-2"><input name={`max_${b.id}`} type="number" defaultValue={b.maxPct} className="h-9 w-20 rounded-lg border border-border bg-bg/40 px-2" /></td><td className="px-2 py-2"><input name={`points_${b.id}`} type="number" defaultValue={b.points} className="h-9 w-20 rounded-lg border border-border bg-bg/40 px-2" /></td></tr>)}</tbody></table></div>
    <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending?"Saving...":"Save grading bands"}</button>
  </form>;
}
