"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { auditLog } from "@/lib/audit";

export type SimpleState = { ok: boolean; error?: string; fieldErrors?: Record<string, string>; message?: string };
const schema = z.object({ teacherId: z.coerce.number().int().positive(), classGroupId: z.coerce.number().int().positive(), learningAreaId: z.coerce.number().int().positive() });

export async function addAssignmentAction(_prev: SimpleState, formData: FormData): Promise<SimpleState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const parsed = schema.safeParse({ teacherId: formData.get("teacherId"), classGroupId: formData.get("classGroupId"), learningAreaId: formData.get("learningAreaId") });
  if (!parsed.success) return { ok: false, error: "All fields are required." };
  const [teacher, cls, area] = await Promise.all([
    db.staffProfile.findFirst({ where: { userId: parsed.data.teacherId, schoolId: session.schoolId } }),
    db.classGroup.findFirst({ where: { id: parsed.data.classGroupId, schoolId: session.schoolId } }),
    db.learningArea.findFirst({ where: { id: parsed.data.learningAreaId, schoolId: session.schoolId } }),
  ]);
  if (!teacher || !cls || !area) return { ok: false, error: "Invalid teacher, class, or learning area." };
  await db.teachingAssignment.upsert({ where: { classGroupId_learningAreaId: { classGroupId: parsed.data.classGroupId, learningAreaId: parsed.data.learningAreaId } }, update: { teacherId: parsed.data.teacherId, schoolId: session.schoolId }, create: { schoolId: session.schoolId, teacherId: parsed.data.teacherId, classGroupId: parsed.data.classGroupId, learningAreaId: parsed.data.learningAreaId } });
  await auditLog({ schoolId: session.schoolId, userId: session.id, action: "assignment.upsert", entity: "TeachingAssignment", detail: `${parsed.data.teacherId}/${parsed.data.classGroupId}/${parsed.data.learningAreaId}` });
  return { ok: true, message: "Assignment saved." };
}
