"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getEffectiveSchoolId } from "@/lib/school-context";
import { auditLog } from "@/lib/audit";

export type SimpleState = { ok: boolean; error?: string; fieldErrors?: Record<string, string>; message?: string };
const schema = z.object({ name: z.string().min(1, "School name required").max(120), motto: z.string().max(200).optional().default(""), address: z.string().max(300).optional().default(""), knecCode: z.string().max(50).optional().default(""), logoUrl: z.string().max(500000).optional().default(""), allowAreaHeadsToEnterMarks: z.string().optional(), teacherCongratsMessage: z.string().max(500).optional().default(""), teacherImproveMessage: z.string().max(500).optional().default("") });

export async function saveBrandingAction(_prev: SimpleState, formData: FormData): Promise<SimpleState> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized." };
  if (!session.isSuperuser) return { ok: false, error: "Only the global superadmin can change school branding." };
  const schoolId = await getEffectiveSchoolId(session);
  if (!schoolId) return { ok: false, error: "Select a school in Superadmin first." };
  const logoUrlInput = String(formData.get("logoUrl") || "").trim();
  const file = formData.get("logoFile") as File | null;
  let logoUrl = logoUrlInput;
  if (file && file.size > 0) {
    if (file.size > 2 * 1024 * 1024) return { ok: false, error: "Logo file must be under 2MB.", fieldErrors: { logoFile: "File too large." } };
    const buf = Buffer.from(await file.arrayBuffer());
    const mime = file.type || "image/png";
    logoUrl = `data:${mime};base64,${buf.toString("base64")}`;
  }
  const parsed = schema.safeParse({ name: String(formData.get("name") || "").trim(), motto: String(formData.get("motto") || "").trim(), address: String(formData.get("address") || "").trim(), knecCode: String(formData.get("knecCode") || "").trim(), logoUrl, allowAreaHeadsToEnterMarks: String(formData.get("allowAreaHeadsToEnterMarks") || ""), teacherCongratsMessage: String(formData.get("teacherCongratsMessage") || "").trim(), teacherImproveMessage: String(formData.get("teacherImproveMessage") || "").trim() });
  if (!parsed.success) { const fe = parsed.error.flatten().fieldErrors; return { ok: false, error: "Please fix fields.", fieldErrors: { name: fe.name?.[0] || "" } }; }
  const allowAreaHeadsToEnterMarks = formData.get("allowAreaHeadsToEnterMarks") === "on";
  await db.school.update({ where: { id: schoolId }, data: { name: parsed.data.name, motto: parsed.data.motto, address: parsed.data.address, knecCode: parsed.data.knecCode, allowAreaHeadsToEnterMarks, teacherCongratsMessage: parsed.data.teacherCongratsMessage, teacherImproveMessage: parsed.data.teacherImproveMessage, ...(parsed.data.logoUrl ? { logoUrl: parsed.data.logoUrl } : {}) } });
  await auditLog({ schoolId, userId: session.id, action: "school.branding.update", entity: "School", entityId: schoolId });
  return { ok: true, message: "Branding saved." };
}
