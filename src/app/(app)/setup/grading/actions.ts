"use server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { DEFAULT_BANDS } from "@/lib/cbe/grading";
import { auditLog } from "@/lib/audit";

export type SimpleState = { ok: boolean; error?: string; message?: string };

export async function ensureSchemeAction(_prev: SimpleState, _formData: FormData): Promise<SimpleState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const existing = await db.gradingScheme.findFirst({ where: { schoolId: session.schoolId } });
  if (existing) return { ok: true, message: "Scheme already exists." };
  const scheme = await db.gradingScheme.create({ data: { schoolId: session.schoolId, name: "School CBE Scheme", effectiveFrom: new Date() } });
  await db.gradeBand.createMany({ data: DEFAULT_BANDS.map(b => ({ schemeId: scheme.id, code: b.code, label: b.label, minPct: b.minPct, maxPct: b.maxPct, points: b.points, descriptor: b.descriptor })) });
  await auditLog({ schoolId: session.schoolId, userId: session.id, action: "grading.ensure", entity: "GradingScheme", entityId: scheme.id });
  return { ok: true, message: "Default scheme created." };
}

export async function saveBandsAction(_prev: SimpleState, formData: FormData): Promise<SimpleState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const schemeId = Number(formData.get("schemeId"));
  const scheme = await db.gradingScheme.findFirst({ where: { id: schemeId, schoolId: session.schoolId } });
  if (!scheme) return { ok: false, error: "Scheme not found." };
  const ids = formData.getAll("bandId").map(Number).filter(Number.isFinite);
  for (const id of ids) {
    const minPct = Number(formData.get(`min_${id}`)); const maxPct = Number(formData.get(`max_${id}`)); const points = Number(formData.get(`points_${id}`));
    const code = String(formData.get(`code_${id}`) || "").trim(); const label = String(formData.get(`label_${id}`) || "").trim();
    if (!code || !label || !Number.isFinite(minPct) || !Number.isFinite(maxPct) || !Number.isFinite(points)) return { ok: false, error: `Invalid band values for ${code || id}.` };
    if (minPct < 0 || maxPct > 100 || minPct > maxPct) return { ok: false, error: `Invalid range for ${code}.` };
    await db.gradeBand.updateMany({ where: { id, schemeId }, data: { code, label, minPct, maxPct, points } });
  }
  await auditLog({ schoolId: session.schoolId, userId: session.id, action: "grading.update", entity: "GradingScheme", entityId: schemeId });
  return { ok: true, message: "Grading bands saved." };
}
