"use server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { learnerImportRowSchema } from "@/lib/validators";

export type LearnerFormState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> };

export async function updateLearnerAction(_prev: LearnerFormState, formData: FormData): Promise<LearnerFormState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { error: "Unauthorized." };
  const id = Number(formData.get("id"));
  if (!Number.isFinite(id)) return { error: "Invalid learner." };
  const genderRaw = String(formData.get("gender") || "").trim().toUpperCase();
  const status = String(formData.get("status") || "active").trim();
  const parsed = learnerImportRowSchema.safeParse({
    admissionNo: String(formData.get("admissionNo") || "").trim(),
    firstName: String(formData.get("firstName") || "").trim(),
    surname: String(formData.get("surname") || "").trim(),
    lastName: String(formData.get("lastName") || "").trim(),
    gender: genderRaw === "M" || genderRaw === "F" ? genderRaw : genderRaw ? "X" : null,
  });
  if (!parsed.success || (genderRaw && genderRaw !== "M" && genderRaw !== "F")) {
    const flat = parsed.success ? { gender: ["Gender must be M or F"] } : parsed.error.flatten().fieldErrors;
    return { error: "Please fix the highlighted fields.", fieldErrors: { admissionNo: flat.admissionNo?.[0] || "", firstName: flat.firstName?.[0] || "", gender: (flat as any).gender?.[0] || "" } };
  }
  const { admissionNo, firstName, surname, lastName, gender } = parsed.data;
  const existing = await db.learner.findFirst({ where: { schoolId: session.schoolId, admissionNo, NOT: { id } } });
  if (existing) return { error: `Admission number ${admissionNo} already exists.`, fieldErrors: { admissionNo: "This admission number already exists." } };

  const guardianName = String(formData.get("guardianName") || "").trim();
  const guardianPhone = String(formData.get("guardianPhone") || "").trim();
  const guardianEmail = String(formData.get("guardianEmail") || "").trim();
  const guardianRelation = String(formData.get("guardianRelationship") || "").trim();
  let primaryGuardianId: number | null | undefined = undefined;
  let guardianIdToConnect: number | undefined;
  if (guardianName && guardianPhone) {
    const g = await db.guardian.upsert({
      where: { schoolId_phone: { schoolId: session.schoolId, phone: guardianPhone } },
      update: { name: guardianName, email: guardianEmail, relationship: guardianRelation || "Parent" },
      create: { schoolId: session.schoolId, name: guardianName, phone: guardianPhone, email: guardianEmail, relationship: guardianRelation || "Parent", consent: false },
    });
    primaryGuardianId = g.id;
    guardianIdToConnect = g.id;
  } else if (!guardianName && !guardianPhone) {
    primaryGuardianId = null; // clear
  }

  await db.learner.updateMany({
    where: { id, schoolId: session.schoolId },
    data: {
      admissionNo, firstName, surname: surname || "", lastName: lastName || "", gender: (gender as any) || null, status: status as any,
      ...(primaryGuardianId !== undefined ? { primaryGuardianId } : {}),
    },
  });
  if (guardianIdToConnect) {
    await db.learner.update({ where: { id }, data: { guardians: { connect: { id: guardianIdToConnect } } } }).catch(() => {});
  }
  return { ok: true };
}
