"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { assertAdmin } from "@/lib/permissions";
import { examSchema } from "@/lib/validators";
import { redirect } from "next/navigation";

export type ExamFormState = { error?: string; fieldErrors?: Record<string, string> };

export async function createExamAction(_prev: ExamFormState, formData: FormData): Promise<ExamFormState> {
  const session = assertAdmin(await getSession());
  const parsed = examSchema.safeParse({
    name: String(formData.get("name") || "").trim(),
    kind: String(formData.get("kind") || "cat"),
    termId: formData.get("termId"),
  });
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return { error: "Please fix the highlighted fields.", fieldErrors: { name: flat.name?.[0] || "", kind: flat.kind?.[0] || "", termId: flat.termId?.[0] || "" } };
  }
  const term = await db.term.findFirst({ where: { id: parsed.data.termId, academicYear: { schoolId: session.schoolId } } });
  if (!term) return { error: "Selected term was not found.", fieldErrors: { termId: "Invalid term." } };
  const exam = await db.exam.create({ data: { schoolId: session.schoolId, termId: parsed.data.termId, name: parsed.data.name, kind: parsed.data.kind as any } });
  redirect(`/exams/${exam.id}?created=1`);
}
