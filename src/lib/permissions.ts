import { db } from "./db";
import type { SessionUser } from "./auth";

export async function canManageSchool(session: SessionUser) {
  return session.role === "admin";
}

export async function canEnterMarks(session: SessionUser, classGroupId: number, learningAreaId: number) {
  if (session.role === "admin") return true;
  const assignment = await db.teachingAssignment.findFirst({
    where: { schoolId: session.schoolId, teacherId: session.id, classGroupId, learningAreaId },
    select: { id: true },
  });
  return !!assignment;
}
