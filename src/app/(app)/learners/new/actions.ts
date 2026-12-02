"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { assertAdmin } from "@/lib/permissions";
import { learnerImportRowSchema } from "@/lib/validators";
import { redirect } from "next/navigation";

export type LearnerFormState = { error?: string; fieldErrors?: Record<string, string>; values?: Record<string, string> };

export async function createLearnerAction(_prev: LearnerFormState, formData: FormData): Promise<LearnerFormState> {
  const session = assertAdmin(await getSession());
  const vals = {
    admissionNo: String(formData.get("admissionNo") || ""),
    firstName: String(formData.get("firstName") || ""),
    surname: String(formData.get("surname") || ""),
    lastName: String(formData.get("lastName") || ""),
    gender: String(formData.get("gender") || ""),
    guardianName: String(formData.get("guardianName") || ""),
    guardianPhone: String(formData.get("guardianPhone") || ""),
    guardianRelationship: String(formData.get("guardianRelationship") || ""),
    guardianEmail: String(formData.get("guardianEmail") || ""),
    classGroupId: String(formData.get("classGroupId") || ""),
  };
  const genderRaw = vals.gender.trim().toUpperCase();
  const parsed = learnerImportRowSchema.safeParse({
    admissionNo: vals.admissionNo.trim(),
    firstName: vals.firstName.trim(),
    surname: vals.surname.trim(),
    lastName: vals.lastName.trim(),
    gender: genderRaw === "M" || genderRaw === "F" ? genderRaw : genderRaw ? "X" : null,
  });
  if (!parsed.success || (genderRaw && genderRaw !== "M" && genderRaw !== "F")) {
    const flat = parsed.success ? { gender: ["Gender must be M or F"] } : parsed.error.flatten().fieldErrors;
    return { error: "Please fix the highlighted fields.", fieldErrors: { admissionNo: flat.admissionNo?.[0] || "", firstName: flat.firstName?.[0] || "", gender: (flat as any).gender?.[0] || "" }, values: vals };
  }
  const { admissionNo, firstName, surname, lastName, gender } = parsed.data;
  const existing = await db.learner.findUnique({ where: { schoolId_admissionNo: { schoolId: session.schoolId, admissionNo } } });
  if (existing) return { error: `Admission number ${admissionNo} already exists.`, fieldErrors: { admissionNo: "This admission number already exists." }, values: vals };
  
  const guardianName = String(formData.get("guardianName") || "").trim();
  const guardianPhone = String(formData.get("guardianPhone") || "").trim();
  const guardianEmail = String(formData.get("guardianEmail") || "").trim();
  const guardianRelation = String(formData.get("guardianRelationship") || "").trim();
  const classGroupIdRaw = String(formData.get("classGroupId") || "").trim();
  let primaryGuardianId: number | undefined;
  let guardianId: number | undefined;
  if (guardianName && guardianPhone) {
    const g = await db.guardian.upsert({
      where: { schoolId_phone: { schoolId: session.schoolId, phone: guardianPhone } },
      update: { name: guardianName, email: guardianEmail, relationship: guardianRelation || "Parent" },
      create: { schoolId: session.schoolId, name: guardianName, phone: guardianPhone, email: guardianEmail, relationship: guardianRelation || "Parent", consent: false },
    });
    primaryGuardianId = g.id;
    guardianId = g.id;
  }
  const learner = await db.learner.create({ data: { schoolId: session.schoolId, admissionNo, firstName, surname: surname || "", lastName: lastName || "", gender: gender as any, ...(primaryGuardianId ? { primaryGuardianId } : {}), ...(guardianId ? { guardians: { connect: { id: guardianId } } } : {}) } });
  if (classGroupIdRaw) {
    const cgId = Number(classGroupIdRaw);
    if (Number.isFinite(cgId)) {
      const cg = await db.classGroup.findFirst({ where: { id: cgId, schoolId: session.schoolId } });
      if (cg) {
        try { await db.enrolment.create({ data: { learnerId: learner.id, classGroupId: cg.id } }); } catch {}
      }
    }
  }
  redirect("/learners?created=1");
}
