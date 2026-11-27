import Link from "next/link";
import { BookOpenCheck, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-bg px-4 py-10 sm:py-16">
      <div className="mx-auto w-full max-w-md">
        <Link href="/" className="mb-8 inline-flex items-center gap-2 font-semibold text-text">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-fg"><BookOpenCheck className="h-5 w-5" /></span>
          <span>Vindex <span className="text-primary">Exam Analyzer</span></span>
        </Link>
        <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow)] sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Staff access</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Sign in</h1>
          <p className="mt-2 text-sm leading-6 text-muted">Use your registered email or phone number to access your school workspace.</p>

          <form className="mt-8 space-y-5" action="/dashboard">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-text">Email or phone</label>
              <input id="email" name="email" type="text" autoComplete="username" required placeholder="you@school.edu" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-[var(--ring)]" />
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="block text-sm font-medium text-text">Password</label>
                <span className="text-xs text-muted">Forgot password? Contact admin</span>
              </div>
              <input id="password" name="password" type="password" autoComplete="current-password" required placeholder="Enter your password" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-[var(--ring)]" />
            </div>
            <Button type="submit" className="w-full"><Lock className="h-4 w-4" /> Sign in</Button>
          </form>

          <div className="mt-6 rounded-xl bg-primary-soft/50 p-4 text-sm text-muted">
            <span className="font-medium text-text">Nielsen heuristic:</span> clear labels, visible actions, and helpful guidance reduce sign-in errors.
          </div>
        </div>
      </div>
    </main>
  );
}
