"use server";
import { getSession } from "@/lib/auth";
import { setSelectedSchoolIdForSuperadmin, clearSelectedSchoolIdForSuperadmin } from "@/lib/school-context";
import { db } from "@/lib/db";
import { auditLog } from "@/lib/audit";
import { redirect } from "next/navigation";

export async function selectSchoolAction(formData: FormData) {
  const session = await getSession();
  if (!session?.isSuperuser) return;
  const schoolId = Number(formData.get("schoolId"));
  if (!Number.isFinite(schoolId) || schoolId <= 0) return;
  const exists = await db.school.findUnique({ where: { id: schoolId }, select: { id: true } });
  if (!exists) return;
  await setSelectedSchoolIdForSuperadmin(schoolId);
  redirect("/superadmin");
}

export async function clearSchoolSelectionAction() {
  const session = await getSession();
  if (!session?.isSuperuser) return;
  await clearSelectedSchoolIdForSuperadmin();
  redirect("/superadmin");
}

export async function toggleFreezeSchoolAction(formData: FormData) {
  const session = await getSession();
  if (!session?.isSuperuser) return;
  const schoolId = Number(formData.get("schoolId"));
  if (!Number.isFinite(schoolId)) return;
  const school = await db.school.findUnique({ where: { id: schoolId } });
  if (!school) return;
  await db.school.update({ where: { id: schoolId }, data: { isFrozen: !school.isFrozen } });
  await auditLog({ schoolId, userId: session.id, action: school.isFrozen ? "school.unfreeze" : "school.freeze", entity: "School", entityId: schoolId });
  redirect("/superadmin");
}

export async function deleteSchoolAction(formData: FormData) {
  const session = await getSession();
  if (!session?.isSuperuser) return;
  const schoolId = Number(formData.get("schoolId"));
  if (!Number.isFinite(schoolId)) return;
  await auditLog({ schoolId, userId: session.id, action: "school.delete", entity: "School", entityId: schoolId });
  await db.school.delete({ where: { id: schoolId } });
  redirect("/superadmin");
}