"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession, hashPassword } from "@/lib/auth";
import { auditLog } from "@/lib/audit";

export type ResetState = { ok: boolean; error?: string; message?: string; guardianId?: number };
const schema = z.object({ guardianId: z.coerce.number().int().positive(), password: z.string().min(8, "Min 8 characters") });

export async function resetGuardianPasswordAction(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const parsed = schema.safeParse({ guardianId: formData.get("guardianId"), password: String(formData.get("password") || "") });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message || "Invalid input.", guardianId: Number(formData.get("guardianId")) };
  const res = await db.guardian.updateMany({ where: { id: parsed.data.guardianId, schoolId: session.schoolId }, data: { passwordHash: await hashPassword(parsed.data.password), mustSetPassword: false } });
  if (!res.count) return { ok: false, error: "Guardian not found.", guardianId: parsed.data.guardianId };
  await auditLog({ schoolId: session.schoolId, userId: session.id, action: "guardian.password_reset", entity: "Guardian", entityId: parsed.data.guardianId });
  return { ok: true, message: "Password reset.", guardianId: parsed.data.guardianId };
}
