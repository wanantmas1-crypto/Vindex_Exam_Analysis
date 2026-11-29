import Link from "next/link";
import { CalendarClock, CircleCheck, FilePlus2, GraduationCap, Users, BookOpen, ClipboardList } from "lucide-react";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getEffectiveSchoolId } from "@/lib/school-context";
import { ButtonLink } from "@/components/ui/button";

export const metadata = { title: "Dashboard" };

async function getStats(schoolId: number) {
  try {
    const [learners, staff, exams, classes, areas] = await Promise.all([
      db.learner.count({ where: { schoolId, status: "active" } }),
      db.staffProfile.count({ where: { schoolId, isApproved: true } }),
      db.exam.count({ where: { schoolId } }),
      db.classGroup.count({ where: { schoolId } }),
      db.learningArea.count({ where: { schoolId } }),
    ]);
    return { learners, staff, exams, classes, areas };
  } catch {
    return null;
  }
}

export default async function DashboardPage() {
  const session = await getSession();
  const schoolId = session ? await getEffectiveSchoolId(session) : null;
  const stats = schoolId ? await getStats(schoolId) : null;
  const cards = [
    { label: "Active learners", value: stats?.learners ?? "—", icon: GraduationCap, href: "/learners" },
    { label: "Staff members", value: stats?.staff ?? "—", icon: Users, href: "/setup" },
    { label: "Exams", value: stats?.exams ?? "—", icon: CalendarClock, href: "/exams" },
    { label: "Classes / Areas", value: stats ? `${stats.classes} / ${stats.areas}` : "—", icon: BookOpen, href: "/classes" },
  ];

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Dashboard</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Welcome{session?.name ? `, ${session.name}` : ""}</h1>
          <p className="mt-2 text-muted">Overview of your school workspace, exams, and setup status.</p>
        </div>
        <ButtonLink href="/exams/new"><FilePlus2 className="h-4 w-4" />Create exam</ButtonLink>
      </div>

      {!schoolId && session?.isSuperuser && (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Select a school in <Link className="underline font-medium" href="/superadmin">Superadmin</Link> to view its dashboard.
        </div>
      )}
      {!stats && schoolId && (
        <div className="mt-6 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm text-text">
          <strong>No data or connection issue.</strong> Check database connection and seed/setup for this school.
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href} className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:shadow-[var(--shadow)]">
            <div className="flex items-center justify-between"><p className="text-sm font-medium text-muted">{label}</p><span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary"><Icon className="h-5 w-5" /></span></div>
            <p className="mt-4 text-3xl font-bold tracking-tight">{value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
          <div className="flex items-center gap-2"><ClipboardList className="h-5 w-5 text-primary" /><h2 className="text-lg font-semibold">Quick actions</h2></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              ["/exams/new", "Create exam"],
              ["/learners", "Manage learners"],
              ["/classes", "Manage classes"],
              ["/areas", "Learning areas"],
              ["/analysis", "View analysis"],
              ["/setup", "School setup"],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm font-medium hover:bg-surface-alt">{label}</Link>
            ))}
          </div>
        </section>
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
          <div className="flex items-center gap-2"><CircleCheck className="h-5 w-5 text-primary" /><h2 className="text-lg font-semibold">Setup checklist</h2></div>
          <ul className="mt-4 space-y-3 text-sm text-muted">
            <li>Select a school (Superadmin) then configure years, terms, classes, and learning areas.</li>
            <li>Set grading scales and school branding (Superadmin only for branding).</li>
          </ul>
        </section>
      </div>
    </div>
  );
}