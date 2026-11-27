import Link from "next/link";
import { BarChart3, BookOpenCheck, CalendarClock, CircleCheck, FilePlus2, GraduationCap, Users } from "lucide-react";
import { Container } from "@/components/container";
import { ButtonLink } from "@/components/ui/button";

const stats = [
  { label: "Active learners", value: "0", icon: GraduationCap },
  { label: "Staff members", value: "0", icon: Users },
  { label: "Exams this term", value: "0", icon: CalendarClock },
  { label: "Completed submissions", value: "0%", icon: CircleCheck },
];

export const metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-bg text-text">
      <header className="border-b border-border/80 bg-surface/80 backdrop-blur">
        <Container className="flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 font-semibold"><span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-fg"><BookOpenCheck className="h-5 w-5" /></span>Vindex <span className="text-primary">Exam Analyzer</span></Link>
          <div className="flex items-center gap-2"><ButtonLink href="/login" variant="secondary" className="h-10 px-4">Sign out</ButtonLink></div>
        </Container>
      </header>

      <Container className="py-8 sm:py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">Dashboard</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">School workspace</h1>
            <p className="mt-2 text-muted">A clean overview of setup, exams, and progress. Status and next actions are visible at a glance.</p>
          </div>
          <ButtonLink href="/dashboard"><FilePlus2 className="h-4 w-4" />Create exam</ButtonLink>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
              <div className="flex items-center justify-between"><p className="text-sm font-medium text-muted">{label}</p><span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary"><Icon className="h-5 w-5" /></span></div>
              <p className="mt-4 text-3xl font-bold tracking-tight">{value}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_.9fr]">
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <div className="flex items-center gap-2"><BarChart3 className="h-5 w-5 text-primary" /><h2 className="text-lg font-semibold">Getting started</h2></div>
            <p className="mt-2 text-sm leading-6 text-muted">This Vercel-ready foundation preserves core CBE logic. Connect your database and implement the workflows below.</p>
            <div className="mt-5 space-y-3">
              {["Configure DATABASE_URL and AUTH_SECRET", "Run Prisma migrations and seed a school", "Build exam, mark entry, analysis, and parent portal flows"].map((item, i) => (
                <div key={item} className="flex items-start gap-3 rounded-xl border border-border bg-bg/50 p-4">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">{i + 1}</span>
                  <p className="text-sm leading-6 text-text">{item}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Design principles</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-muted">
              <li><span className="font-medium text-text">Visibility:</span> status, progress, and outcomes stay clear.</li>
              <li><span className="font-medium text-text">Consistency:</span> same colors, spacing, and components across pages.</li>
              <li><span className="font-medium text-text">Error prevention:</span> clear labels, safe actions, and helpful feedback.</li>
              <li><span className="font-medium text-text">Accessibility:</span> focus states, contrast, readable typography.</li>
            </ul>
          </section>
        </div>
      </Container>
    </main>
  );
}
