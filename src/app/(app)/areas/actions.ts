"use server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { assertAdmin } from "@/lib/permissions";

export type SimpleAreaState = { ok: boolean; error?: string; message?: string };

export async function setAreaHeadAction(_prev: SimpleAreaState, formData: FormData): Promise<SimpleAreaState> {
  const session = assertAdmin(await getSession());
  const areaId = Number(formData.get("areaId"));
  const headTeacherIdRaw = String(formData.get("headTeacherId") || "").trim();
  const headTeacherId = headTeacherIdRaw ? Number(headTeacherIdRaw) : null;
  if (!Number.isFinite(areaId)) return { ok: false, error: "Invalid area." };
  const area = await db.learningArea.findFirst({ where: { id: areaId, schoolId: session.schoolId } });
  if (!area) return { ok: false, error: "Learning area not found." };
  if (headTeacherId) {
    // Enforce: head must be a teacher assigned to this learning area
    const hasAssignment = await db.teachingAssignment.findFirst({
      where: { schoolId: session.schoolId, learningAreaId: areaId, teacherId: headTeacherId },
    });
    if (!hasAssignment) return { ok: false, error: "Head teacher must be assigned to teach this learning area." };
  }
  await db.learningArea.update({ where: { id: areaId }, data: { headTeacherId } });
  return { ok: true, message: "Area head updated." };
}