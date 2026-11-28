import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { assertAdmin } from "@/lib/permissions";
import { examSchema } from "@/lib/validators";

export const metadata = { title: "New Exam" };

async function createExam(formData: FormData) {
  "use server";
  const session = assertAdmin(await getSession());
  const parsed = examSchema.safeParse({ name: String(formData.get("name") || "").trim(), kind: String(formData.get("kind") || "cat"), termId: formData.get("termId") });
  if (!parsed.success) redirect("/exams/new?error=invalid");
  const exam = await db.exam.create({ data: { schoolId: session.schoolId, termId: parsed.data.termId, name: parsed.data.name, kind: parsed.data.kind as any } });
  redirect(`/exams/${exam.id}`);
}

export default async function NewExamPage() {
  const session = await getSession();
  let terms: any[] = []; let error = "";
  try {
    if (session) terms = await db.term.findMany({ where: { academicYear: { schoolId: session.schoolId } }, include: { academicYear: true }, orderBy: [{ academicYear: { year: "desc" } }, { number: "desc" }] });
  } catch (e: any) { error = e.message; }
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Exams</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Create exam</h1>
      <p className="mt-2 text-muted">Create an exam record. Add papers and enter marks after creation.</p>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">Database error: {error}</div>}
      <form action={createExam} className="mt-6 space-y-5 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <div><label className="mb-1.5 block text-sm font-medium">Exam name</label><input name="name" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" placeholder="e.g. Term 1 Opener" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Kind</label><select name="kind" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm">{["opener","cat","midterm","endterm","project","practical"].map(k=><option key={k} value={k}>{k}</option>)}</select></div>
        <div><label className="mb-1.5 block text-sm font-medium">Term</label><select name="termId" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Select term</option>{terms.map(t=><option key={t.id} value={t.id}>T{t.number} - {t.academicYear.year}</option>)}</select></div>
        <button className="inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white">Create exam</button>
      </form>
    </div>
  );
}
