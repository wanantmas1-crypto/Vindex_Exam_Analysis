import Link from "next/link";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "Setup" };
export const instant = false;

export default async function SetupPage() {
  const session = await getSession();
  if (!session || (!session.isSuperuser && session.role !== "admin")) {
    return <div className="max-w-2xl"><h1 className="text-2xl font-bold">Not allowed</h1><p className="mt-2 text-muted">Only school admins can access setup.</p></div>;
  }
  let counts: any = null;
  try {
    if (session) {
      const [years, terms, classes, areas, assignments, learners] = await Promise.all([
        db.academicYear.count({ where: { schoolId: session.schoolId } }),
        db.term.count({ where: { academicYear: { schoolId: session.schoolId } } }),
        db.classGroup.count({ where: { schoolId: session.schoolId } }),
        db.learningArea.count({ where: { schoolId: session.schoolId } }),
        db.teachingAssignment.count({ where: { schoolId: session.schoolId } }),
        db.learner.count({ where: { schoolId: session.schoolId } }),
      ]);
      counts = { years, terms, classes, areas, assignments, learners };
    }
  } catch {}
  const items = [
    { href: "/setup/years", label: "Academic Years & Terms", desc: "Set up years, terms, and reporting dates.", count: counts ? `${counts.years}/${counts.terms}` : undefined },
    { href: "/setup/grading", label: "Grading Scales", desc: "View CBE grading bands and scheme.", count: undefined },
    { href: "/areas", label: "Learning Areas", desc: "Define subjects/learning areas and pathways.", count: counts?.areas },
    { href: "/classes", label: "Classes / Streams", desc: "Create class groups and assign class teachers.", count: counts?.classes },
    { href: "/setup/staff", label: "Staff", desc: "Manage staff accounts and roles.", count: undefined },
    { href: "/setup/assignments", label: "Teaching Assignments", desc: "Assign teachers to class learning areas.", count: counts?.assignments },
    { href: "/learners", label: "Learners", desc: "Add learners and manage enrolments.", count: counts?.learners },
    { href: "/guardians", label: "Guardians", desc: "Manage parents/guardians and portal access.", count: undefined },
    { href: "/setup/comments", label: "Comment Bank", desc: "Reusable teacher/principal report comments.", count: undefined },
    ...(session?.isSuperuser ? [{ href: "/setup/branding", label: "School Branding", desc: "School name, logo, address, and motto. (Superadmin only)", count: undefined }] : []),
    { href: "/setup/audit", label: "Audit Log", desc: "Track mark changes and post-submission corrections.", count: undefined },
  ];
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">School setup</h1>
      <p className="mt-2 text-muted">Configure the school structure needed before mark entry and analysis.</p>
      <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <p className="font-semibold">Recommended setup order (follow this flow to avoid confusion):</p>
        <ol className="mt-2 list-decimal pl-5 space-y-1">
          <li>Branding (superadmin) — school name, logo, motto, address.</li>
          <li>Academic Years & Terms</li>
          <li>Grading Scales</li>
          <li>Learning Areas</li>
          <li>Classes / Streams</li>
          <li>Staff</li>
          <li>Teaching Assignments</li>
          <li>Learners (+ enrolments into classes)</li>
          <li>Guardians (optional)</li>
          <li>Exams</li>
        </ol>
        <p className="mt-3 font-semibold">== Note: do steps 2–5 before 7–11 so assignments, enrolments, and exams have the right data to reference.</p>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <Link key={item.href} href={item.href} className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:shadow-[var(--shadow)]">
            <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">{item.label}</h2><p className="mt-1 text-sm leading-6 text-muted">{item.desc}</p></div>{item.count !== undefined && <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">{item.count}</span>}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
