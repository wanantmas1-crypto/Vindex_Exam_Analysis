import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { assertAdmin } from "@/lib/permissions";
import { NewClassForm } from "./form";

export const metadata = { title: "Add Class" };

export default async function NewClassPage() {
  const session = await getSession();
  let years: any[] = [];
  if (session?.role === "admin") years = await db.academicYear.findMany({ where: { schoolId: session.schoolId }, orderBy: { year: "desc" } }).catch(() => []);
  if (session && session.role !== "admin") { const { redirect } = await import("next/navigation"); redirect("/dashboard"); }
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Classes</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Add class</h1>
      <p className="mt-2 text-sm text-muted">Need a template? <a href="/api/import/templates/classes?format=xlsx" className="text-primary hover:underline">Download XLSX template</a>.</p>
      <NewClassForm years={years.map((y) => ({ id: y.id, year: y.year }))} />
    </div>
  );
}
