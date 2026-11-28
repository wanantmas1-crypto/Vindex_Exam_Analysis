"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { processQueuedMessages } from "@/lib/messaging";
import { auditLog } from "@/lib/audit";

export type SendState = { ok: boolean; error?: string; message?: string };
const schema = z.object({ examId: z.coerce.number().int().positive(), classId: z.coerce.number().int().positive() });

export async function queueMessagesAction(_prev: SendState, formData: FormData): Promise<SendState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const parsed = schema.safeParse({ examId: formData.get("examId"), classId: formData.get("classId") });
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const exam = await db.exam.findFirst({ where: { id: parsed.data.examId, schoolId: session.schoolId } });
  const cls = await db.classGroup.findFirst({ where: { id: parsed.data.classId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: { include: { guardians: true, primaryGuardian: true } } } } } });
  if (!exam || !cls) return { ok: false, error: "Exam or class not found." };
  let count = 0;
  for (const e of cls.enrolments) {
    const guardians = e.learner.guardians.length ? e.learner.guardians : (e.learner.primaryGuardian ? [e.learner.primaryGuardian] : []);
    for (const g of guardians) {
      await db.outboundMessage.upsert({
        where: { examId_learnerId_guardianId_channel: { examId: parsed.data.examId, learnerId: e.learner.id, guardianId: g.id, channel: "sms" } },
        update: { body: `Results for ${e.learner.firstName} in ${exam.name} are available on the parent portal.` },
        create: { schoolId: session.schoolId, examId: parsed.data.examId, learnerId: e.learner.id, guardianId: g.id, channel: "sms", toNumber: g.phone, body: `Results for ${e.learner.firstName} in ${exam.name} are available on the parent portal.` },
      });
      count++;
    }
  }
  await auditLog({ schoolId: session.schoolId, userId: session.id, action: "messages.queue", entity: "Exam", entityId: parsed.data.examId, detail: `class=${parsed.data.classId} count=${count}` });
  return { ok: true, message: `Queued ${count} notification(s).` };
}

export async function processMessagesAction(_prev: SendState, formData: FormData): Promise<SendState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const parsed = schema.safeParse({ examId: formData.get("examId"), classId: formData.get("classId") });
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  await processQueuedMessages(100);
  await auditLog({ schoolId: session.schoolId, userId: session.id, action: "messages.process", entity: "Exam", entityId: parsed.data.examId });
  return { ok: true, message: "Queued messages processed." };
}
