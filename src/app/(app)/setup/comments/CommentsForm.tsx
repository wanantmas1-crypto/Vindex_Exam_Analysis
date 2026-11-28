"use client";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { addCommentAction, type SimpleState } from "./actions";
const init: SimpleState = { ok: false };
export function AddCommentForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState(addCommentAction, init);
  useEffect(() => { if (state.ok) router.refresh(); }, [state.ok, router]);
  return (
    <form action={action} className="mt-6 grid gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:grid-cols-4">
      <div className="sm:col-span-4">{state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}{state.message && <div className="rounded-xl border border-success/20 bg-success/10 p-3 text-sm text-success">{state.message}</div>}</div>
      <select name="role" className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="teacher">Teacher</option><option value="principal">Principal</option></select>
      <div><input name="label" placeholder="Label" required className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.label && <p className="text-xs text-danger mt-1">{state.fieldErrors.label}</p>}</div>
      <div className="sm:col-span-2"><input name="text" placeholder="Comment text" required className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.text && <p className="text-xs text-danger mt-1">{state.fieldErrors.text}</p>}</div>
      <button disabled={pending} className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white sm:col-span-4 disabled:opacity-60">{pending ? "Adding..." : "Add comment"}</button>
    </form>
  );
}
