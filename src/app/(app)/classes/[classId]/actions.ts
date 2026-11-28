"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { auditLog } from "@/lib/audit";

export type EnrolState = { ok: boolean; error?: string; fieldErrors?: Record<string, string>; message?: string };
const schema = z.object({ classGroupId: z.coerce.number().int().positive(), learnerId: z.coerce.number().int().positive() });

export async function enrollLearnerAction(_prev: EnrolState, formData: FormData): Promise<EnrolState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const parsed = schema.safeParse({ classGroupId: formData.get("classGroupId"), learnerId: formData.get("learnerId") });
  if (!parsed.success) return { ok: false, error: "Select a valid learner.", fieldErrors: { learnerId: "Select a learner." } };
  const [cls, learner] = await Promise.all([
    db.classGroup.findFirst({ where: { id: parsed.data.classGroupId, schoolId: session.schoolId } }),
    db.learner.findFirst({ where: { id: parsed.data.learnerId, schoolId: session.schoolId } }),
  ]);
  if (!cls || !learner) return { ok: false, error: "Learner or class not found." };
  await db.enrolment.upsert({ where: { learnerId_classGroupId: { learnerId: parsed.data.learnerId, classGroupId: parsed.data.classGroupId } }, update: {}, create: { learnerId: parsed.data.learnerId, classGroupId: parsed.data.classGroupId } });
  await auditLog({ schoolId: session.schoolId, userId: session.id, action: "enrolment.upsert", entity: "ClassGroup", entityId: parsed.data.classGroupId, detail: `learner=${parsed.data.learnerId}` });
  return { ok: true, message: "Learner enrolled." };
}
