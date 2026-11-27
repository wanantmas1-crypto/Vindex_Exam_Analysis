import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-bg text-text">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Vindex Exam Analyzer</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">CBE exam analysis, rebuilt for Vercel</h1>
          <p className="mt-5 text-lg leading-8 text-muted">
            A modern Next.js + Postgres foundation that preserves the core Vindex Exam Analyzer logic: raw-marks-only storage, CBE grading bands, analytics, audits, and reporting workflows.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dashboard" className="inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white">Open Dashboard</Link>
            <Link href="/login" className="inline-flex h-11 items-center rounded-xl border border-border bg-surface px-5 text-sm font-semibold">Staff Login</Link>
          </div>
        </div>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["CBE Grading", "Data-driven grade bands and decimal-safe scoring."],
            ["Mark Entry", "Autosave, submit, corrections, and audit trails."],
            ["Analytics", "Class sheets, distributions, rankings, and trends."],
            ["Vercel Ready", "Next.js app with Postgres/Blob-compatible architecture."],
          ].map(([title, desc]) => (
            <div key={title} className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
              <div className="font-semibold">{title}</div>
              <p className="mt-2 text-sm leading-6 text-muted">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
