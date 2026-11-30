import Link from "next/link";
import { BookOpenCheck } from "lucide-react";
import { ResetPasswordForm } from "./form";

export const metadata = { title: "Reset password" };
export const instant = false;

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <main className="min-h-screen bg-bg px-4 py-10 sm:py-16">
      <div className="mx-auto w-full max-w-md">
        <Link href="/" className="mb-8 inline-flex items-center gap-2 font-semibold text-text">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-fg"><BookOpenCheck className="h-5 w-5" /></span>
          <span>Vindex <span className="text-primary">Exam Analyzer</span></span>
        </Link>
        <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow)] sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Account recovery</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Reset password</h1>
          {!token ? (
            <p className="mt-4 text-sm text-red-700">Missing reset token. Request a new link from the forgot password page.</p>
          ) : (
            <ResetPasswordForm token={token} />
          )}
          <p className="mt-4 text-center text-sm text-muted">
            <Link href="/login" className="text-primary hover:underline">Back to sign in</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
