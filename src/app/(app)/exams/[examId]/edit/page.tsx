import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { EditExamForm } from "./form";

export const metadata = { title: "Edit Exam" };

export default async function EditExamPage({ params }: { params: Promise<{ examId: string }> }) {
  const { examId } = await params;
  const session = await getSession();
  const id = Number(examId);
  if (!session) notFound();
  if (session.role !== "admin") redirect("/dashboard");
  let exam: any = null; let terms: any[] = [];
  try {
    [exam, terms] = await Promise.all([
      db.exam.findFirst({ where: { id, schoolId: session.schoolId } }),
      db.term.findMany({ where: { academicYear: { schoolId: session.schoolId } }, include: { academicYear: true }, orderBy: [{ academicYear: { year: "desc" } }, { number: "desc" }] }),
    ]);
  } catch {}
  if (!exam) notFound();
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Exams</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Edit exam</h1>
      <EditExamForm exam={exam} terms={terms} />
    </div>
  );
}
