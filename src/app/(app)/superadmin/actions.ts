"use server";
import { getSession } from "@/lib/auth";
import { setSelectedSchoolIdForSuperadmin, clearSelectedSchoolIdForSuperadmin } from "@/lib/school-context";
import { db } from "@/lib/db";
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