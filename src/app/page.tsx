"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ClipboardList, BarChart3, FileText } from "lucide-react";
import { Container } from "@/components/container";
import { SiteHeader } from "@/components/site-header";
import { ButtonLink } from "@/components/ui/button";

const featureTabs = [
  {
    id: "teachers",
    label: "Teachers",
    items: [
      "Enter marks for assigned classes and learning areas",
      "Save progress and submit marks securely",
      "View submission status clearly",
    ],
  },
  {
    id: "admins",
    label: "Admins",
    items: [
      "Review results and class summaries",
      "Track performance across terms",
      "Manage school structure and reports",
    ],
  },
  {
    id: "parents",
    label: "Parents",
    items: [
      "Sign in to the parent portal",
      "View child report cards and results",
      "Access clear, easy-to-read reports",
    ],
  },
];

const workflowSteps = [
  {
    title: "Set up",
    desc: "School admins set classes, subjects, and terms.",
    image: "/window.svg",
  },
  {
    title: "Enter marks",
    desc: "Teachers enter and submit marks for their classes.",
    image: "/globe.svg",
  },
  {
    title: "Review & report",
    desc: "Admins review results and share report cards with parents.",
    image: "/file.svg",
  },
];

export default function Home() {
  const [activeTab, setActiveTab] = useState(featureTabs[0].id);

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

      <section id="features" className="py-16 sm:py-20">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">Features</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">What you can do</h2>
            <p className="mt-3 leading-7 text-muted">Choose a role to see key features.</p>
          </div>

          <div className="mx-auto mt-8 max-w-3xl">
            <div className="flex flex-wrap justify-center gap-2 rounded-2xl border border-border bg-surface p-2">
              {featureTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={
                    activeTab === tab.id
                      ? "rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-fg"
                      : "rounded-xl px-4 py-2 text-sm font-semibold text-muted hover:bg-bg hover:text-text"
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mt-6 rounded-2xl border border-border bg-surface p-6 shadow-sm">
              <ul className="space-y-3">
                {featureTabs
                  .find((tab) => tab.id === activeTab)
                  ?.items.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm leading-6 text-text">
                      <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                        <ClipboardList className="h-3.5 w-3.5" />
                      </span>
                      {item}
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        </Container>
      </section>

      <section id="workflow" className="border-y border-border/70 bg-surface/50 py-16 sm:py-20">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">Workflow</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">How it works</h2>
            <p className="mt-3 leading-7 text-muted">Simple steps from setup to reports.</p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {workflowSteps.map((step, idx) => (
              <div key={step.title} className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
                <div className="flex items-center justify-center rounded-xl border border-border bg-bg p-6">
                  <Image src={step.image} alt="" width={120} height={120} className="h-24 w-24 object-contain" />
                </div>
                <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-primary">Step {idx + 1}</div>
                <h3 className="mt-2 font-semibold text-text">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{step.desc}</p>
              </div>
            ))}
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