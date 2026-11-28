"use server";
import { z } from "zod";
import { getSession, hashPassword, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { auditLog } from "@/lib/audit";

export type PasswordState = { ok: boolean; error?: string; fieldErrors?: Record<string, string>; message?: string };
const schema = z.object({ current: z.string().min(1, "Current password is required"), next: z.string().min(8, "New password must be at least 8 characters") });

export async function changePasswordAction(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized." };
  const parsed = schema.safeParse({ current: String(formData.get("current") || ""), next: String(formData.get("next") || "") });
  if (!parsed.success) { const fe = parsed.error.flatten().fieldErrors; return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: { current: fe.current?.[0] || "", next: fe.next?.[0] || "" } }; }
  const user = await db.user.findUnique({ where: { id: session.id } });
  if (!user || !(await verifyPassword(parsed.data.current, user.passwordHash))) return { ok: false, error: "Current password is incorrect.", fieldErrors: { current: "Incorrect password." } };
  await db.user.update({ where: { id: session.id }, data: { passwordHash: await hashPassword(parsed.data.next) } });
  await auditLog({ schoolId: session.schoolId, userId: session.id, action: "account.password_change", entity: "User", entityId: session.id });
  return { ok: true, message: "Password updated." };
}
