import Link from "next/link";
import { BarChart3, ClipboardList, FileText, Users } from "lucide-react";
import { Container } from "@/components/container";
import { SiteHeader } from "@/components/site-header";
import { ButtonLink } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="min-h-screen bg-bg text-text">
      <SiteHeader />
      <section className="relative overflow-hidden border-b border-border/70">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(49,90,101,0.12),_transparent_55%)]" />
        <Container className="relative py-16 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
              CBE Exam Analysis
            </p>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              Vindex Exam Analyzer
            </h1>
            <p className="mt-6 text-base leading-7 text-muted sm:text-lg">
              A simple system for your school to record CBE marks, view results, and share clear reports with staff and parents.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/login">Sign in</ButtonLink>
              <ButtonLink href="/parents" variant="secondary">Parent portal</ButtonLink>
            </div>
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">What you can do</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Built for your school</h2>
            <p className="mt-3 leading-7 text-muted">
              Everything you need to manage exam marks and reports in one place.
            </p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            <article className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <ClipboardList className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold text-text">Enter marks</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Teachers enter and submit marks securely for their classes and learning areas.
              </p>
            </article>
            <article className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <BarChart3 className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold text-text">View results</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Admins review class results, summaries, and performance to support decisions.
              </p>
            </article>
            <article className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold text-text">Share reports</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Generate clear report cards and let parents view them through the parent portal.
              </p>
            </article>
          </div>
        </Container>
      </section>

      <section className="border-y border-border/70 bg-surface/50 py-16 sm:py-20">
        <Container>
          <div className="mx-auto max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">Who it is for</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Made for your school community</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex items-center gap-2 font-semibold text-text">
                  <Users className="h-5 w-5 text-primary" />
                  School staff
                </div>
                <p className="mt-2 text-sm leading-6 text-muted">
                  Teachers and administrators record marks, track progress, and produce reports.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex items-center gap-2 font-semibold text-text">
                  <Users className="h-5 w-5 text-primary" />
                  Parents
                </div>
                <p className="mt-2 text-sm leading-6 text-muted">
                  Parents sign in to the parent portal to view their child’s reports.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <footer className="py-8">
        <Container className="flex flex-col gap-2 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>Vindex Exam Analyzer</p>
          <div className="flex gap-4">
            <Link href="/login" className="hover:text-text">Sign in</Link>
            <Link href="/parents" className="hover:text-text">Parent portal</Link>
          </div>
        </Container>
      </footer>
    </main>
  );
}