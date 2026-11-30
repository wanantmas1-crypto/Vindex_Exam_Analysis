"use client";
import { useActionState } from "react";
import { forgotPasswordAction, type ForgotState } from "./actions";

const initial: ForgotState = {};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, initial);
  return (
    <form action={formAction} className="mt-6 space-y-4">
      {state?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">{state.error}</p>}
      {state?.message && <p className="rounded-xl bg-green-50 px-3 py-2 text-sm text-green-700 ring-1 ring-green-200">{state.message}</p>}
      <div>
        <label className="mb-1 block text-sm font-medium">Email</label>
        <input name="email" type="email" className="h-11 w-full rounded-xl border border-border bg-bg px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft" placeholder="you@school.com" required />
      </div>
      <button disabled={pending} className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-fg hover:opacity-95 disabled:opacity-60">
        {pending ? "Sending..." : "Send reset link"}
      </button>
    </form>
  );
}
