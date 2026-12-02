"use server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export type GuardianFormState = { ok?: boolean; error?: string };

export async function updateGuardianAction(_prev: GuardianFormState, formData: FormData): Promise<GuardianFormState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { error: "Unauthorized." };
  const id = Number(formData.get("id"));
  if (!Number.isFinite(id)) return { error: "Invalid guardian." };
  const name = String(formData.get("name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const relationship = String(formData.get("relationship") || "").trim();
  if (!name || !phone) return { error: "Name and phone are required." };
  try {
    await db.guardian.updateMany({ where: { id, schoolId: session.schoolId }, data: { name, phone, email, relationship } });
    return { ok: true };
  } catch (e: any) {
    return { error: e?.message || "Failed to save." };
  }
}

export async function deleteGuardianAction(formData: FormData): Promise<void> {
  const session = await getSession();
  if (!session || session.role !== "admin") redirect("/login");
  const id = Number(formData.get("id"));
  if (!id) redirect("/guardians");
  await db.guardian.deleteMany({ where: { id, schoolId: session.schoolId } });
  redirect("/guardians");
}
