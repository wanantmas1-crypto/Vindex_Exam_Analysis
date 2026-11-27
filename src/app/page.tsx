import Link from "next/link";
import { ArrowRight, BarChart3, CheckCircle2, FileSpreadsheet, Lock, ShieldCheck, Users, Workflow } from "lucide-react";
import { Container } from "@/components/container";
import { SiteHeader } from "@/components/site-header";
import { ButtonLink } from "@/components/ui/button";

const features = [
  { icon: CheckCircle2, title: "CBE grading logic", desc: "Decimal-safe scoring, configurable grade bands, and raw-marks-only storage." },
  { icon: FileSpreadsheet, title: "Mark entry workflow", desc: "Autosave, submit, corrections, conflict awareness, and audit history." },
  { icon: BarChart3, title: "Analytics & reports", desc: "Class sheets, distributions, rankings, term summaries, and report cards." },
  { icon: Users, title: "Role-based access", desc: "Clear staff, admin, and parent experiences with appropriate permissions." },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-bg text-text">
      <SiteHeader />
      <section className="relative overflow-hidden border-b border-border/70">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(49,90,101,0.12),_transparent_55%)]" />
        <Container className="relative grid gap-12 py-16 sm:py-20 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:py-24">
          <div>
            <p className="inline-flex items-center rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">Modern CBE platform</p>
            <h1 className="mt-5 max-w-3xl text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              Exam analysis that’s clear, reliable, and <span className="text-primary">ready for Vercel</span>.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-muted sm:text-lg">
              Vindex Exam Analyzer brings mark entry, CBE grading, analytics, and parent reporting into one modern workflow. The design preserves the familiar brand colors while improving clarity, speed, and accessibility.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/dashboard">Open dashboard <ArrowRight className="h-4 w-4" /></ButtonLink>
              <ButtonLink href="/login" variant="secondary">Staff sign in</ButtonLink>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" />Raw marks preserved</span>
              <span className="inline-flex items-center gap-2"><Lock className="h-4 w-4 text-primary" />Role-aware access</span>
              <span className="inline-flex items-center gap-2"><Workflow className="h-4 w-4 text-primary" />Guided workflows</span>
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-surface/95 p-6 shadow-[var(--shadow)] backdrop-blur">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-text">System overview</p>
                <p className="text-sm text-muted">Designed for clarity and confidence</p>
              </div>
              <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">Nielsen-informed</span>
            </div>
            <div className="mt-6 space-y-3">
              {[
                ["Visibility of status", "Progress, submission, and save states are always visible."],
                ["Error prevention", "Validation, confirmations, and clear action labels reduce mistakes."],
                ["Recognition over recall", "Consistent navigation, labels, and visual cues guide users."],
              ].map(([title, desc]) => (
                <div key={title} className="rounded-2xl border border-border bg-bg/60 p-4">
                  <div className="font-medium text-text">{title}</div>
                  <p className="mt-1 text-sm leading-6 text-muted">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <section id="features" className="py-16 sm:py-20">
        <Container>
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">Features</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Built for real school workflows</h2>
            <p className="mt-3 leading-7 text-muted">Core exam-analysis capabilities, presented with modern, accessible UI patterns and the same trusted color language.</p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {features.map(({ icon: Icon, title, desc }) => (
              <article key={title} className="rounded-2xl border border-border bg-surface p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-[var(--shadow)]">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary"><Icon className="h-5 w-5" /></div>
                <h3 className="mt-4 font-semibold text-text">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{desc}</p>
              </article>
            ))}
          </div>
        </Container>
      </section>

      <section id="workflow" className="border-y border-border/70 bg-surface/50 py-16 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-2 lg:items-start">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">Workflow</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Simple steps, fewer mistakes</h2>
            <p className="mt-3 leading-7 text-muted">The interface prioritizes recognition, feedback, and user control — key Nielsen heuristics for high-stakes academic data.</p>
          </div>
          <ol className="space-y-4">
            {[
              ["Set up school structure", "Create years, terms, classes, learning areas, and assignments with clear guidance."],
              ["Enter and review marks", "Teachers work with visible status, autosave feedback, and safe submit actions."],
              ["Analyze and report", "Admins review progress, generate insights, and release results confidently."],
            ].map(([title, desc], i) => (
              <li key={title} className="flex gap-4 rounded-2xl border border-border bg-surface p-5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-fg">{i + 1}</span>
                <div>
                  <div className="font-semibold">{title}</div>
                  <p className="mt-1 text-sm leading-6 text-muted">{desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <footer className="py-8">
        <Container className="flex flex-col gap-2 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Vindex Exam Analyzer. Built for Vercel deployment.</p>
          <div className="flex gap-4">
            <Link href="/login" className="hover:text-text">Sign in</Link>
            <Link href="/dashboard" className="hover:text-text">Dashboard</Link>
          </div>
        </Container>
      </footer>
    </main>
  );
}
