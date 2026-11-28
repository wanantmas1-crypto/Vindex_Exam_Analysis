"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { examSchema } from "@/lib/validators";
import { redirect } from "next/navigation";

export type ExamEditState = { error?: string; fieldErrors?: Record<string, string> };

export async function updateExamAction(_prev: ExamEditState, formData: FormData): Promise<ExamEditState> {
  const session = await getSession();
  if (!session || session.role !== "admin") redirect("/login");
  const examId = Number(formData.get("examId"));
  const parsed = examSchema.safeParse({ name: String(formData.get("name") || "").trim(), kind: String(formData.get("kind") || "cat"), termId: formData.get("termId") });
  if (!examId || !parsed.success) {
    const flat = parsed.success ? {} : parsed.error.flatten().fieldErrors;
    return { error: "Please fix the highlighted fields.", fieldErrors: { name: flat.name?.[0] || "", kind: flat.kind?.[0] || "", termId: flat.termId?.[0] || "" } };
  }
  const term = await db.term.findFirst({ where: { id: parsed.data.termId, academicYear: { schoolId: session.schoolId } } });
  if (!term) return { error: "Selected term not found.", fieldErrors: { termId: "Invalid term." } };
  const res = await db.exam.updateMany({ where: { id: examId, schoolId: session.schoolId }, data: { name: parsed.data.name, kind: parsed.data.kind as any, termId: parsed.data.termId } });
  if (!res.count) return { error: "Exam not found." };
  redirect(`/exams/${examId}?saved=1`);
}
