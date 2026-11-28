"use client";
import { useActionState } from "react";
import { changePasswordAction, type PasswordState } from "./actions";
const init: PasswordState = { ok: false };
export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, init);
  return <form action={action} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
    {state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}
    {state.message && <div className="rounded-xl border border-success/20 bg-success/10 p-3 text-sm text-success">{state.message}</div>}
    <div><label className="mb-1.5 block text-sm font-medium">Current password</label><input name="current" type="password" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.current && <p className="text-xs text-danger mt-1">{state.fieldErrors.current}</p>}</div>
    <div><label className="mb-1.5 block text-sm font-medium">New password</label><input name="next" type="password" required minLength={8} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.next && <p className="text-xs text-danger mt-1">{state.fieldErrors.next}</p>}</div>
    <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending?"Updating...":"Update password"}</button>
  </form>;
}
