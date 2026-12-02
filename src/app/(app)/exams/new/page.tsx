import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { NewExamForm } from "./form";

export const metadata = { title: "New Exam" };

export default async function NewExamPage() {
  const session = await getSession();
  if (session && session.role !== "admin") redirect("/dashboard");
  let terms: any[] = [];
  let areas: any[] = [];
  try {
    if (session) {
      terms = await db.term.findMany({ where: { academicYear: { schoolId: session.schoolId } }, include: { academicYear: true }, orderBy: [{ academicYear: { year: "desc" } }, { number: "desc" }] });
      areas = await db.learningArea.findMany({ where: { schoolId: session.schoolId }, orderBy: { name: "asc" } });
    }
  } catch {}
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Exams</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Create exam</h1>
      <p className="mt-2 text-muted">Set up an exam. Papers can be created automatically for all learning areas.</p>
      <NewExamForm terms={terms} areas={areas} />
    </div>
  );
}
