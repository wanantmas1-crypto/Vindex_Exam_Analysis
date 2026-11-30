"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const labels: Record<string, string> = {
  dashboard: "Home",
  exams: "Exams",
  new: "New",
  learners: "Learners",
  classes: "Classes",
  areas: "Learning Areas",
  guardians: "Guardians",
  analysis: "Analysis",
  setup: "Setup",
  staff: "Staff",
  years: "Years",
  grading: "Grading",
  branding: "Branding",
  comments: "Comments",
  assignments: "Assignments",
  audit: "Audit",
  superadmin: "Superadmin",
  schools: "Schools",
  enter: "Enter marks",
  reports: "Reports",
  report: "Report",
  send: "Send",
  sheet: "Sheet",
  comments: "Comments",
};

export function Breadcrumbs() {
  const pathname = usePathname() || "/";
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0 || (parts.length === 1 && parts[0] === "dashboard")) return null;
  const crumbs: { href: string; label: string }[] = [{ href: "/dashboard", label: "Home" }];
  let acc = "";
  for (const p of parts) {
    acc += "/" + p;
    if (p === "dashboard") continue;
    const label = labels[p] || (p.match(/^\d+$/) ? `#${p}` : p.replace(/-/g, " "));
    crumbs.push({ href: acc, label: label.charAt(0).toUpperCase() + label.slice(1) });
  }
  return (
    <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1">
        {crumbs.map((c, i) => (
          <li key={c.href} className="flex items-center gap-1">
            {i > 0 && <span className="text-border">/</span>}
            {i === crumbs.length - 1 ? (
              <span className="font-medium text-text">{c.label}</span>
            ) : (
              <Link href={c.href} className="hover:text-text hover:underline">{c.label}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
