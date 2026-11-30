"use client";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Home } from "lucide-react";
import Link from "next/link";

export function NavControls() {
  const router = useRouter();
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted hover:bg-surface-alt hover:text-text"
        aria-label="Go back"
      >
        <ArrowLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => router.forward()}
        className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted hover:bg-surface-alt hover:text-text"
        aria-label="Go forward"
      >
        <ArrowRight className="h-4 w-4" />
      </button>
      <Link
        href="/dashboard"
        className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted hover:bg-surface-alt hover:text-text"
        aria-label="Go home"
      >
        <Home className="h-4 w-4" />
      </Link>
    </div>
  );
}