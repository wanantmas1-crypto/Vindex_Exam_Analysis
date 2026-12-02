import Link from "next/link";
export const instant = false;
import { BookOpenCheck, LayoutDashboard, GraduationCap, Users, BookOpen, ClipboardList, BarChart3, Settings, LogOut, UserRound, Shield } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getEffectiveSchoolId } from "@/lib/school-context";
import { db } from "@/lib/db";
import { logoutAction } from "@/app/login/actions";
import { NavControls } from "@/components/nav-controls";
import { Breadcrumbs } from "@/components/breadcrumbs";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "teacher"] },
  { href: "/setup", label: "Setup", icon: Settings, roles: ["admin"] },
  { href: "/exams", label: "Exams", icon: ClipboardList, roles: ["admin", "teacher"] },
  { href: "/learners", label: "Learners", icon: GraduationCap, roles: ["admin"] },
  { href: "/classes", label: "Classes", icon: Users, roles: ["admin"] },
  { href: "/areas", label: "Learning Areas", icon: BookOpen, roles: ["admin"] },
  { href: "/guardians", label: "Guardians", icon: UserRound, roles: ["admin"] },
  { href: "/analysis", label: "Analysis", icon: BarChart3, roles: ["admin"] },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (session) {
    try { await db.user.update({ where: { id: session.id }, data: { lastSeenAt: new Date() } }); } catch {}
  }
  const effectiveSchoolId = session ? await getEffectiveSchoolId(session) : null;
  const isSuperadmin = session?.isSuperuser === true;
  let selectedSchoolName: string | null = null;
  if (effectiveSchoolId) {
    try {
      const s = await db.school.findUnique({ where: { id: effectiveSchoolId }, select: { name: true } });
      selectedSchoolName = s?.name ?? null;
    } catch {}
  }
  return (
    <div className="min-h-screen bg-bg text-text">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Link href={isSuperadmin ? "/superadmin" : "/dashboard"} className="flex items-center gap-2 font-semibold">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-fg"><BookOpenCheck className="h-5 w-5" /></span>
              <span className="hidden sm:inline">Vindex <span className="text-primary">{isSuperadmin ? "Platform" : "Exam Analyzer"}</span></span>
            </Link>
            <NavControls />
          </div>
          <nav className="hidden items-center gap-1 lg:flex">
            {isSuperadmin ? (
              <>
                <Link href="/superadmin" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-surface-alt hover:text-text">
                  <Shield className="h-4 w-4" />Platform
                </Link>
                {effectiveSchoolId && (
                  <Link href="/setup" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-surface-alt hover:text-text">
                    <Settings className="h-4 w-4" />Setup
                  </Link>
                )}
              </>
            ) : (
              nav.filter((i) => i.roles.includes((session?.role as any) || "teacher")).map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-surface-alt hover:text-text">
                  <Icon className="h-4 w-4" />{label}
                </Link>
              ))
            )}
          </nav>
          <div className="flex items-center gap-3">
            {selectedSchoolName && (
              <span className="max-w-[120px] truncate text-[10px] rounded-full bg-primary-soft px-2 py-1 text-primary font-medium sm:max-w-[220px] sm:text-xs" title={selectedSchoolName}>{selectedSchoolName}</span>
            )}
            <div className="hidden text-right sm:block">
              <div className="text-sm font-medium">{session?.name || "User"}</div>
              <div className="text-xs text-muted capitalize">{isSuperadmin ? "superadmin" : (session?.role || "staff")}</div>
            </div>
            <Link href="/account/password" className="hidden sm:inline-flex h-10 items-center rounded-xl border border-border bg-surface px-3 text-sm font-medium hover:bg-surface-alt">Password</Link>
            <form action={logoutAction}>
              <button className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-medium hover:bg-surface-alt">
                <LogOut className="h-4 w-4" /><span className="hidden sm:inline">Sign out</span>
              </button>
            </form>
          </div>
        </div>
        {/* Mobile nav */}
        <div className="border-t border-border/60 bg-surface/95 lg:hidden">
          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2">
            {isSuperadmin ? (
              <>
                <Link href="/superadmin" className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-muted hover:bg-surface-alt hover:text-text">
                  <Shield className="h-4 w-4" />Platform
                </Link>
                {effectiveSchoolId && (
                  <Link href="/setup" className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-muted hover:bg-surface-alt hover:text-text">
                    <Settings className="h-4 w-4" />Setup
                  </Link>
                )}
              </>
            ) : (
              nav.filter((i) => i.roles.includes((session?.role as any) || "teacher")).map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-muted hover:bg-surface-alt hover:text-text">
                  <Icon className="h-4 w-4" />{label}
                </Link>
              ))
            )}
          </div>
        </div>
      </header>
      {isSuperadmin && !effectiveSchoolId && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-sm text-amber-900 text-center">
          Superadmin: select a school in <Link className="underline font-medium" href="/superadmin">Superadmin</Link> to view and manage its data.
        </div>
      )}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Breadcrumbs />
        {children}
      </main>
    </div>
  );
}
