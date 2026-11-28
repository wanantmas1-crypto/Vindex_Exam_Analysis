import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { NewExamForm } from "./form";

export const metadata = { title: "New Exam" };

export default async function NewExamPage() {
  const session = await getSession();
  if (session && session.role !== "admin") redirect("/dashboard");
  let terms: any[] = [];
  try {
    if (session) terms = await db.term.findMany({ where: { academicYear: { schoolId: session.schoolId } }, include: { academicYear: true }, orderBy: [{ academicYear: { year: "desc" } }, { number: "desc" }] });
  } catch {}
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Exams</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Create exam</h1>
      <p className="mt-2 text-muted">Set up an exam, then add papers and enter marks.</p>
      <NewExamForm terms={terms} />
    </div>
  );
}
