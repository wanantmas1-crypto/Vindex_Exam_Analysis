"use server";

import { db } from "@/lib/db";
import { getSession, hashPassword } from "@/lib/auth";
import { assertAdmin } from "@/lib/permissions";
import { guardianImportRowSchema } from "@/lib/validators";
import { redirect } from "next/navigation";

export type GuardianFormState = { error?: string; fieldErrors?: Record<string, string> };

export async function createGuardianAction(_prev: GuardianFormState, formData: FormData): Promise<GuardianFormState> {
  const session = assertAdmin(await getSession());
  const password = String(formData.get("password") || "").trim();
  const parsed = guardianImportRowSchema.safeParse({
    name: String(formData.get("name") || "").trim(),
    phone: String(formData.get("phone") || "").trim(),
    email: String(formData.get("email") || "").trim(),
  });
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return { error: "Please fix the highlighted fields.", fieldErrors: { name: flat.name?.[0] || "", phone: flat.phone?.[0] || "", email: flat.email?.[0] || "" } };
  }
  if (password && password.length < 8) return { error: "Password must be at least 8 characters.", fieldErrors: { password: "At least 8 characters." } };
  const existing = await db.guardian.findUnique({ where: { schoolId_phone: { schoolId: session.schoolId, phone: parsed.data.phone } } });
  if (existing) return { error: "A guardian with this phone number already exists.", fieldErrors: { phone: "This phone number is already used." } };
  const passwordHash = password ? await hashPassword(password) : "";
  await db.guardian.create({ data: { schoolId: session.schoolId, name: parsed.data.name, phone: parsed.data.phone, email: parsed.data.email || "", passwordHash, mustSetPassword: !passwordHash } });
  redirect("/guardians?created=1");
}
