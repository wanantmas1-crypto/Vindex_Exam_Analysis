import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getEffectiveSchoolId } from "@/lib/school-context";
import { BrandingForm } from "./BrandingForm";
import Link from "next/link";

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
  const schoolId = await getEffectiveSchoolId(session);
  if (!schoolId) {
    return (
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">School branding</h1>
        <p className="mt-2 text-muted">Select a school in <Link className="underline" href="/superadmin">Superadmin</Link> first.</p>
      </div>
    );
  }
  let school: any = null;
  try { school = await db.school.findUnique({ where: { id: schoolId } }); } catch {}
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">School branding</h1>
      <p className="mt-2 text-muted">Editing branding for the selected school (superadmin). Use Superadmin to switch schools.</p>
      <BrandingForm school={school} />
    </div>
  );
}
