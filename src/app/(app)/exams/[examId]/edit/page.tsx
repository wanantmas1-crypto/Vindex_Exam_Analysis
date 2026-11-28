import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const metadata = { title: "Edit Exam" };

async function updateExam(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const examId = Number(formData.get("examId"));
  const parsed = (await import("@/lib/validators")).examSchema.safeParse({ name: String(formData.get("name") || "").trim(), kind: String(formData.get("kind") || "cat"), termId: formData.get("termId") });
  if (!examId || !parsed.success) redirect(`/exams/${examId}/edit?error=invalid`);
  await db.exam.updateMany({ where: { id: examId, schoolId: session.schoolId }, data: { name: parsed.data.name, kind: parsed.data.kind as any, termId: parsed.data.termId } });
  redirect(`/exams/${examId}`);
}

export default async function EditExamPage({ params }: { params: Promise<{ examId: string }> }) {
  const { examId } = await params;
  const session = await getSession();
  const id = Number(examId);
  if (!session) notFound();
  let exam: any = null; let terms: any[] = []; let error = "";
  try {
    [exam, terms] = await Promise.all([
      db.exam.findFirst({ where: { id, schoolId: session.schoolId } }),
      db.term.findMany({ where: { academicYear: { schoolId: session.schoolId } }, include: { academicYear: true }, orderBy: [{ academicYear: { year: "desc" } }, { number: "desc" }] }),
    ]);
    if (!exam) notFound();
  } catch (e: any) { error = e.message; }
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Exams</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Edit exam</h1>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <form action={updateExam} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <input type="hidden" name="examId" value={exam?.id} />
        <div><label className="mb-1.5 block text-sm font-medium">Exam name</label><input name="name" defaultValue={exam?.name || ""} required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Kind</label><select name="kind" defaultValue={exam?.kind || "cat"} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm">{["opener","cat","midterm","endterm","project","practical"].map(k=><option key={k} value={k}>{k}</option>)}</select></div>
        <div><label className="mb-1.5 block text-sm font-medium">Term</label><select name="termId" defaultValue={exam?.termId} required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm">{terms.map(t=><option key={t.id} value={t.id}>T{t.number} - {t.academicYear.year}</option>)}</select></div>
        <button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Save changes</button>
      </form>
    </div>
  );
}
