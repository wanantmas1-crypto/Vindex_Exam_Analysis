import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { BrandingForm } from "./BrandingForm";

export const metadata = { title: "School Branding" };

export default async function BrandingPage() {
  const session = await getSession();
  if (!session) {
    return <div className="max-w-2xl"><p className="text-muted">Please sign in.</p></div>;
  }
  if (!session.isSuperuser) {
    return (
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">School branding</h1>
        <p className="mt-2 text-muted">Only the global superadmin can change school branding.</p>
      </div>
    );
  }
  let school: any = null;
  try { school = await db.school.findUnique({ where: { id: session.schoolId } }); } catch {}
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">School branding</h1>
      <p className="mt-2 text-muted">Logo, motto, and school details used on reports and the portal. (Global superadmin only)</p>
      <BrandingForm school={school} />
    </div>
  );
}
