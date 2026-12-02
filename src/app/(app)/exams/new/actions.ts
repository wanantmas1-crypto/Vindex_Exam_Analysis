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

  const gradesRaw = String(formData.get("grades") || "").trim();
  const grades = gradesRaw.split(",").map(s => Number(s.trim())).filter(n => [7,8,9].includes(n));
  if (grades.length === 0) return { error: "Select at least one grade." };

  const maxScore = Number(formData.get("maxScore") || 100);
  const weight = Number(formData.get("weight") || 1);
  if (!Number.isFinite(maxScore) || maxScore <= 0) return { error: "Maximum score must be a positive number." };
  if (!Number.isFinite(weight) || weight <= 0) return { error: "Weight must be a positive number." };

  const exam = await db.exam.create({ data: { schoolId: session.schoolId, termId: parsed.data.termId, name: parsed.data.name, kind: parsed.data.kind as any } });

  const areaMode = String(formData.get("areaMode") || "all");
  let areaIds: number[] = [];
  if (areaMode === "all") {
    const areas = await db.learningArea.findMany({ where: { schoolId: session.schoolId }, select: { id: true } });
    areaIds = areas.map(a => a.id);
  } else {
    const idsRaw = String(formData.get("selectedAreaIds") || "").trim();
    areaIds = idsRaw ? idsRaw.split(",").map(s => Number(s.trim())).filter(n => Number.isFinite(n)) : [];
    if (areaIds.length === 0) {
      return { error: "Select at least one learning area, or choose 'All learning areas'." };
    }
  }

  for (const areaId of areaIds) {
    for (const g of grades) {
      try {
        await db.examPaper.create({ data: { examId: exam.id, learningAreaId: areaId, grade: g, maxScore, weight } });
      } catch (_) { /* ignore duplicates */ }
    }
  }
  redirect(`/exams/${exam.id}?created=1`);
}
