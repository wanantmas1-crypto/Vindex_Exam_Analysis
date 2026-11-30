"use client";
import { useActionState } from "react";
import Link from "next/link";
import { resetPasswordAction, type ResetState } from "./actions";

const initial: ResetState = {};

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, initial);
  if (state?.ok) {
    return (
      <div className="mt-6 space-y-4">
        <p className="rounded-xl bg-green-50 px-3 py-2 text-sm text-green-700 ring-1 ring-green-200">{state.message}</p>
        <Link href="/login" className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-fg hover:opacity-95">Go to sign in</Link>
      </div>
    );
  }
  return (
    <form action={formAction} className="mt-6 space-y-4">
      <input type="hidden" name="token" value={token} />
      {state?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">{state.error}</p>}
      <div>
        <label className="mb-1 block text-sm font-medium">New password</label>
        <input name="password" type="password" className="h-11 w-full rounded-xl border border-border bg-bg px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft" placeholder="At least 8 characters" required minLength={8} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Confirm password</label>
        <input name="confirm" type="password" className="h-11 w-full rounded-xl border border-border bg-bg px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft" placeholder="Repeat password" required minLength={8} />
      </div>
      <button disabled={pending} className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-fg hover:opacity-95 disabled:opacity-60">
        {pending ? "Resetting..." : "Reset password"}
      </button>
    </form>
  );
}
