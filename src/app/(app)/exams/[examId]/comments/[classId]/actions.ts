"use server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { auditLog } from "@/lib/audit";

export type CommentState = { ok: boolean; error?: string; message?: string };

export async function saveCommentsAction(_prev: CommentState, formData: FormData): Promise<CommentState> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized." };
  if (!["admin", "teacher"].includes(session.role)) return { ok: false, error: "Forbidden." };
  const examId = Number(formData.get("examId"));
  const classId = Number(formData.get("classId"));
  const exam = await db.exam.findFirst({ where: { id: examId, schoolId: session.schoolId } });
  const cls = await db.classGroup.findFirst({ where: { id: classId, schoolId: session.schoolId } });
  if (!exam || !cls) return { ok: false, error: "Exam or class not found." };
  const learnerIds = formData.getAll("learnerId").map(Number).filter(Number.isFinite);
  for (const learnerId of learnerIds) {
    const teacherComment = String(formData.get(`teacher_${learnerId}`) || "").trim().slice(0, 1000);
    const principalComment = String(formData.get(`principal_${learnerId}`) || "").trim().slice(0, 1000);
    await db.reportComment.upsert({ where: { examId_learnerId: { examId, learnerId } }, update: { teacherComment, principalComment }, create: { examId, learnerId, teacherComment, principalComment } });
  }
  await auditLog({ schoolId: session.schoolId, userId: session.id, action: "comments.save", entity: "Exam", entityId: examId, detail: `class=${classId} count=${learnerIds.length}` });
  return { ok: true, message: "Comments saved." };
}
