"use server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getEffectiveSchoolId } from "@/lib/school-context";
import { areaSchema } from "@/lib/validators";

export type AreaFormState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> };

export async function updateAreaAction(_prev: AreaFormState, formData: FormData): Promise<AreaFormState> {
  const session = await getSession();
  if (!session || (session.role !== "admin" && !session.isSuperuser)) return { error: "Unauthorized." };
  const schoolId = session.isSuperuser ? await getEffectiveSchoolId(session) : session.schoolId;
  if (!schoolId) return { error: "No school selected." };
  const id = Number(formData.get("id"));
  if (!Number.isFinite(id)) return { error: "Invalid area." };
  const parsed = areaSchema.safeParse({
    code: String(formData.get("code") || "").trim().toUpperCase(),
    name: String(formData.get("name") || "").trim(),
    kind: "core",
  });
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return { error: "Please fix the highlighted fields.", fieldErrors: { code: flat.code?.[0] || "", name: flat.name?.[0] || "" } };
  }
  const { code, name } = parsed.data;
  const existing = await db.learningArea.findFirst({ where: { schoolId, code, NOT: { id } } });
  if (existing) return { error: `Learning area code ${code} already exists.`, fieldErrors: { code: "This code already exists." } };
  await db.learningArea.updateMany({ where: { id, schoolId }, data: { code, name } });
  return { ok: true };
}
