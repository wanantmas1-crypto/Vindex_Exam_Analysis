"use client";

import { useActionState } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loginAction, type LoginState } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});

  return (
    <form className="mt-8 space-y-5" action={action}>
      <input type="hidden" name="next" value={next} />
      {state.error && (
        <div className="rounded-xl border border-danger/20 bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          {state.error}
        </div>
      )}
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-text">Email or phone</label>
        <input id="email" name="email" type="text" autoComplete="username" required placeholder="you@school.edu" aria-invalid={!!state.fieldErrors?.email} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-[var(--ring)]" />
        {state.fieldErrors?.email && <p className="mt-1 text-xs text-danger">{state.fieldErrors.email}</p>}
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="password" className="block text-sm font-medium text-text">Password</label>
          <span className="text-xs text-muted">Contact admin for reset</span>
        </div>
        <input id="password" name="password" type="password" autoComplete="current-password" required placeholder="Enter your password" aria-invalid={!!state.fieldErrors?.password} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-[var(--ring)]" />
        {state.fieldErrors?.password && <p className="mt-1 text-xs text-danger">{state.fieldErrors.password}</p>}
      </div>
      <Button type="submit" className="w-full" disabled={pending}>
        <Lock className="h-4 w-4" /> {pending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
