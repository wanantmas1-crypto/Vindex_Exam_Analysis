import Link from "next/link";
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
          <div className="mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
              CBE Exam Analysis
            </p>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-balance sm:text-5xl">
              Vindex Exam Analyzer
            </h1>
            <p className="mt-6 text-base leading-7 text-muted sm:text-lg">
              Record CBE marks, view results, and share report cards for your school. Used by teachers, administrators, and parents.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/login">Sign in</ButtonLink>
              <ButtonLink href="/parents" variant="secondary">Parent portal</ButtonLink>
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