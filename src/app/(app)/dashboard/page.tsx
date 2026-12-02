import Link from "next/link";
import { CalendarClock, CircleCheck, FilePlus2, GraduationCap, Users, BookOpen, ClipboardList } from "lucide-react";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getEffectiveSchoolId } from "@/lib/school-context";
import { ButtonLink } from "@/components/ui/button";

export const metadata = { title: "Dashboard" };
export const instant = false;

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
  const isAdmin = session?.role === "admin";
  const schoolId = session ? await getEffectiveSchoolId(session) : null;
  const stats = schoolId ? await getStats(schoolId) : null;
  let teacherMsg: { type: "late" | "early"; text: string } | null = null;
  if (!isAdmin && schoolId && session) {
    try {
      const school = await db.school.findUnique({ where: { id: schoolId }, select: { teacherCongratsMessage: true, teacherImproveMessage: true } });
      const assignments = await db.teachingAssignment.findMany({ where: { teacherId: session.id, schoolId }, select: { classGroupId: true, learningAreaId: true } });
      if (assignments.length > 0) {
        const papers = await db.examPaper.findMany({
          where: { exam: { schoolId }, OR: assignments.map(a => ({ learningAreaId: a.learningAreaId })) },
          include: { exam: true, submissions: { where: { classGroupId: { in: [...new Set(assignments.map(a => a.classGroupId))] } } } },
          take: 200,
        });
        const now = new Date();
        const hasOverdue = papers.some(p => { const submitted = p.submissions.some(s => s.submittedAt); const isPast = p.exam.date ? new Date(p.exam.date) < now : false; return !submitted && isPast; });
        const hasAnySubmitted = papers.some(p => p.submissions.some(s => s.submittedAt));
        if (hasOverdue && school?.teacherImproveMessage) teacherMsg = { type: "late", text: school.teacherImproveMessage };
        else if (hasAnySubmitted && school?.teacherCongratsMessage) teacherMsg = { type: "early", text: school.teacherCongratsMessage };
      }
    } catch {}
  }
  const cards = isAdmin
    ? [
        { label: "Active learners", value: stats?.learners ?? "—", icon: GraduationCap, href: "/learners" },
        { label: "Staff members", value: stats?.staff ?? "—", icon: Users, href: "/setup" },
        { label: "Exams", value: stats?.exams ?? "—", icon: CalendarClock, href: "/exams" },
        { label: "Classes / Areas", value: stats ? `${stats.classes} / ${stats.areas}` : "—", icon: BookOpen, href: "/classes" },
      ]
    : [{ label: "Exams", value: stats?.exams ?? "—", icon: CalendarClock, href: "/exams" }];

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Dashboard</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Welcome{session?.title ? ` ${session.title}` : ""}{session?.name ? ` ${session.name}` : ""}</h1>
          <p className="mt-2 text-muted">{isAdmin ? "Overview of your school workspace, exams, and setup status." : "View your exams and enter marks for your assigned learning areas."}</p>
        </div>
        {isAdmin && (
          <ButtonLink href="/exams/new">
            <FilePlus2 className="h-4 w-4" />
            Create exam
          </ButtonLink>
        )}
      </div>

      {!isAdmin && teacherMsg && (
        <div className={`mt-6 rounded-2xl border p-4 text-sm ${teacherMsg.type === "late" ? "border-amber-200 bg-amber-50 text-amber-900" : "border-green-200 bg-green-50 text-green-900"}`}>
          {teacherMsg.text}
        </div>
      )}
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

      <div className="mt-6">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
          <div className="flex items-center gap-2"><ClipboardList className="h-5 w-5 text-primary" /><h2 className="text-lg font-semibold">Quick actions</h2></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {isAdmin ? (
              <>
                <Link href="/exams/new" className="rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm font-medium hover:bg-surface-alt">Create exam</Link>
                <Link href="/learners" className="rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm font-medium hover:bg-surface-alt">Manage learners</Link>
                <Link href="/classes" className="rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm font-medium hover:bg-surface-alt">Manage classes</Link>
                <Link href="/areas" className="rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm font-medium hover:bg-surface-alt">Learning areas</Link>
                <Link href="/analysis" className="rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm font-medium hover:bg-surface-alt">View analysis</Link>
                <Link href="/setup" className="rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm font-medium hover:bg-surface-alt">School setup</Link>
              </>
            ) : (
              <>
                <Link href="/exams" className="rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm font-medium hover:bg-surface-alt">My exams</Link>
                <Link href="/analysis" className="rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm font-medium hover:bg-surface-alt">View analysis</Link>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}