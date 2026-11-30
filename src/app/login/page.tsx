import Link from "next/link";

export const instant = false;
import { BookOpenCheck } from "lucide-react";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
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
          <p className="mt-2 text-sm leading-6 text-muted">Use your registered email or username to access your school workspace.</p>
          <LoginForm next={next || "/dashboard"} />
          <p className="mt-4 text-center text-sm">
            <Link href="/forgot-password" className="text-primary hover:underline">Forgot password?</Link>
          </p>
          <div className="mt-6 rounded-xl bg-primary-soft/50 p-4 text-sm text-muted">
            <span className="font-medium text-text">Secure access:</span> your session is protected and role-based.
          </div>
        </div>
      </div>
    </main>
  );
}
