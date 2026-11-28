"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { assertAdmin } from "@/lib/permissions";
import { classSchema } from "@/lib/validators";
import { redirect } from "next/navigation";

export type ClassFormState = { error?: string; fieldErrors?: Record<string, string> };

export async function createClassAction(_prev: ClassFormState, formData: FormData): Promise<ClassFormState> {
  const session = assertAdmin(await getSession());
  const parsed = classSchema.safeParse({
    academicYearId: formData.get("academicYearId"),
    grade: formData.get("grade"),
    stream: String(formData.get("stream") || "").trim().toUpperCase(),
  });
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return { error: "Please fix the highlighted fields.", fieldErrors: { academicYearId: flat.academicYearId?.[0] || "", grade: flat.grade?.[0] || "", stream: flat.stream?.[0] || "" } };
  }
  const { academicYearId, grade, stream } = parsed.data;
  const year = await db.academicYear.findFirst({ where: { id: academicYearId, schoolId: session.schoolId } });
  if (!year) return { error: "Selected academic year was not found.", fieldErrors: { academicYearId: "Invalid academic year." } };
  const existing = await db.classGroup.findUnique({ where: { schoolId_academicYearId_grade_stream: { schoolId: session.schoolId, academicYearId, grade, stream } } });
  if (existing) return { error: `Class G${grade} ${stream} already exists for ${year.year}.`, fieldErrors: { stream: "This class/stream already exists." } };
  await db.classGroup.create({ data: { schoolId: session.schoolId, academicYearId, grade, stream } });
  redirect("/classes?created=1");
}
