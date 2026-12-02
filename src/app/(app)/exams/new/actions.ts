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

  const allAreas = String(formData.get("allAreas") || "on") === "on";
  if (allAreas) {
    const areas = await db.learningArea.findMany({ where: { schoolId: session.schoolId }, select: { id: true } });
    for (const a of areas) {
      const grades = [7, 8, 9];
      for (const g of grades) {
        try {
          await db.examPaper.create({ data: { examId: exam.id, learningAreaId: a.id, grade: g, maxScore: 100, weight: 1 } });
        } catch (_) { /* ignore duplicates */ }
      }
    }
  } else {
    const singleAreaId = Number(formData.get("singleAreaId"));
    const maxScore = Number(formData.get("maxScore") || 100);
    const weight = Number(formData.get("weight") || 1);
    if (!singleAreaId || !Number.isFinite(singleAreaId)) return { error: "Please select a learning area for the single paper exam." };
    if (!Number.isFinite(maxScore) || maxScore <= 0) return { error: "Maximum score must be a positive number." };
    const grades = [7, 8, 9];
    for (const g of grades) {
      try {
        await db.examPaper.create({ data: { examId: exam.id, learningAreaId: singleAreaId, grade: g, maxScore, weight } });
      } catch (_) { /* ignore */ }
    }
  }
  redirect(`/exams/${exam.id}?created=1`);
}
