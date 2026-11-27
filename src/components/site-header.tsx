import Link from "next/link";
import { BarChart3, BookOpenCheck } from "lucide-react";
import { Container } from "./container";
import { ButtonLink } from "./ui/button";

const nav = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "#features", label: "Features" },
  { href: "#workflow", label: "Workflow" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-bg/85 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-text">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-fg"><BookOpenCheck className="h-5 w-5" /></span>
          <span>Vindex <span className="text-primary">Exam Analyzer</span></span>
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          {nav.map((item) => <Link key={item.href} href={item.href} className="text-sm font-medium text-muted transition hover:text-text">{item.label}</Link>)}
        </nav>
        <div className="flex items-center gap-2">
          <ButtonLink href="/login" variant="secondary" className="hidden sm:inline-flex">Sign in</ButtonLink>
          <ButtonLink href="/dashboard" className="h-10 px-4"><BarChart3 className="h-4 w-4" />Dashboard</ButtonLink>
        </div>
      </Container>
    </header>
  );
}
