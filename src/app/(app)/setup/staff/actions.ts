"use server";

import { z } from "zod";
import crypto from "crypto";
import { db } from "@/lib/db";
import { getSession, hashPassword } from "@/lib/auth";
import { getEffectiveSchoolId } from "@/lib/school-context";
import { auditLog } from "@/lib/audit";
import { sendEmail } from "@/lib/email";

export type StaffState = { ok: boolean; error?: string; fieldErrors?: Record<string, string>; message?: string };

const addStaffSchema = z.object({
  email: z.string().email("Valid email required"),
  firstName: z.string().trim().optional().default(""),
  lastName: z.string().trim().optional().default(""),
  title: z.string().trim().optional().default(""),
  password: z.string().min(8, "Password must be at least 8 characters").regex(/[A-Za-z]/, "Password must include a letter").regex(/\d/, "Password must include a number"),
  role: z.enum(["teacher", "admin"]),
});

const inviteSchema = z.object({
  email: z.string().email("Valid email required"),
  firstName: z.string().trim().optional().default(""),
  lastName: z.string().trim().optional().default(""),
  title: z.string().trim().optional().default(""),
  role: z.enum(["teacher", "admin"]),
});

export async function addStaffAction(_prev: StaffState, formData: FormData): Promise<StaffState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const schoolId = await getEffectiveSchoolId(session);
  if (!schoolId) return { ok: false, error: "Select a school first." };
  const parsed = addStaffSchema.safeParse({
    email: String(formData.get("email") || "").trim().toLowerCase(),
    firstName: String(formData.get("firstName") || "").trim(),
    lastName: String(formData.get("lastName") || "").trim(),
    title: String(formData.get("title") || "").trim(),
    password: String(formData.get("password") || ""),
    role: String(formData.get("role") || "teacher"),
  });
  if (!parsed.success) {
    const fe = parsed.error.flatten().fieldErrors;
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: { email: fe.email?.[0] || "", password: fe.password?.[0] || "", role: fe.role?.[0] || "" } };
  }
  const { email, firstName, lastName, title, password, role } = parsed.data;
  const existing = await db.user.findUnique({ where: { email }, include: { profile: true } });
  if (existing?.profile && existing.profile.schoolId !== schoolId) return { ok: false, error: "This email is already associated with another school." };
  const passwordHash = await hashPassword(password);
  const user = await db.user.upsert({ where: { email }, update: { firstName, lastName, title }, create: { email, username: email, firstName, lastName, title, passwordHash, isActive: true } });
  await db.staffProfile.upsert({ where: { userId: user.id }, update: { schoolId, role: role as any, isApproved: true }, create: { userId: user.id, schoolId, role: role as any, isApproved: true } });
  await auditLog({ schoolId, userId: session.id, action: "staff.upsert", entity: "User", entityId: user.id, detail: email });
  return { ok: true, message: "Staff saved." };
}

export async function addStaffInviteAction(_prev: StaffState, formData: FormData): Promise<StaffState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const schoolId = await getEffectiveSchoolId(session);
  if (!schoolId) return { ok: false, error: "Select a school first." };
  const parsed = inviteSchema.safeParse({
    email: String(formData.get("email") || "").trim().toLowerCase(),
    firstName: String(formData.get("firstName") || "").trim(),
    lastName: String(formData.get("lastName") || "").trim(),
    title: String(formData.get("title") || "").trim(),
    role: String(formData.get("role") || "teacher"),
  });
  if (!parsed.success) {
    const fe = parsed.error.flatten().fieldErrors;
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: { email: fe.email?.[0] || "", role: fe.role?.[0] || "" } };
  }
  const { email, firstName, lastName, title, role } = parsed.data;
  const token = crypto.randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  try {
    await db.staffInvite.upsert({
      where: { schoolId_email: { schoolId, email } },
      update: { firstName, lastName, title, role: role as any, acceptedAt: null, userId: null, token, expiresAt },
      create: { schoolId, email, firstName, lastName, title, role: role as any, token, expiresAt },
    });
  } catch (e: any) {
    return { ok: false, error: e.message || "Could not save invite." };
  }
  await auditLog({ schoolId, userId: session.id, action: "staff.invite.create", entity: "StaffInvite", entityId: email });
  const appUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const inviteUrl = `${appUrl.replace(/\/$/, "")}/invite/accept?token=${token}`;
  const school = await db.school.findUnique({ where: { id: schoolId }, select: { name: true } });
  const mail = await sendEmail({
    to: email,
    subject: `You're invited to join ${school?.name || "Vindex Exam Analyzer"}`,
    html: `<p>Hi ${firstName || "there"},</p><p>You have been invited to join <b>${school?.name || "the school"}</b> on Vindex Exam Analyzer.</p><p><a href="${inviteUrl}">Click here to accept your invite</a></p><p>This link expires in 7 days.</p>`,
    text: `You have been invited to join ${school?.name || "the school"}. Accept: ${inviteUrl} (expires in 7 days)`,
  });
  if (!mail.ok) {
    return { ok: true, message: `Invite saved, but email not sent: ${mail.error}. Copy the link from the list.` };
  }
  return { ok: true, message: "Invite saved and email sent." };
}

const resetSchema = z.object({ email: z.string().email("Valid email required"), password: z.string().min(8, "Password must be at least 8 characters").regex(/[A-Za-z]/, "Password must include a letter").regex(/\d/, "Password must include a number") });
export async function resetPasswordAction(_prev: StaffState, formData: FormData): Promise<StaffState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const schoolId = await getEffectiveSchoolId(session);
  if (!schoolId) return { ok: false, error: "Select a school first." };
  const parsed = resetSchema.safeParse({ email: String(formData.get("email") || "").trim().toLowerCase(), password: String(formData.get("password") || "") });
  if (!parsed.success) { const fe = parsed.error.flatten().fieldErrors; return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: { email: fe.email?.[0] || "", password: fe.password?.[0] || "" } }; }
  const res = await db.user.updateMany({ where: { email: parsed.data.email, profile: { schoolId } }, data: { passwordHash: await hashPassword(parsed.data.password) } });
  if (!res.count) return { ok: false, error: "No staff user found for that email in this school." };
  await auditLog({ schoolId, userId: session.id, action: "staff.password_reset", entity: "User", entityId: parsed.data.email });
  return { ok: true, message: "Password reset." };
}

export async function toggleStaffAction(_prev: StaffState, formData: FormData): Promise<StaffState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const schoolId = await getEffectiveSchoolId(session);
  if (!schoolId) return { ok: false, error: "Select a school first." };
  const profileId = Number(formData.get("profileId"));
  const field = String(formData.get("field"));
  if (!profileId || !["approved","active"].includes(field)) return { ok: false, error: "Invalid request." };
  const profile = await db.staffProfile.findFirst({ where: { id: profileId, schoolId }, include: { user: true } });
  if (!profile) return { ok: false, error: "Staff not found." };
  if (field === "approved") await db.staffProfile.update({ where: { id: profileId }, data: { isApproved: !profile.isApproved } });
  if (field === "active") await db.user.update({ where: { id: profile.userId }, data: { isActive: !profile.user.isActive } });
  await auditLog({ schoolId, userId: session.id, action: `staff.toggle_${field}`, entity: "StaffProfile", entityId: profileId });
  return { ok: true, message: "Updated." };
}

export async function updateStaffAction(_prev: StaffState, formData: FormData): Promise<StaffState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const schoolId = await getEffectiveSchoolId(session);
  if (!schoolId) return { ok: false, error: "Select a school first." };
  const profileId = Number(formData.get("profileId"));
  if (!profileId) return { ok: false, error: "Invalid staff." };
  const profile = await db.staffProfile.findFirst({ where: { id: profileId, schoolId } });
  if (!profile) return { ok: false, error: "Staff not found." };
  const firstName = String(formData.get("firstName") || "").trim();
  const lastName = String(formData.get("lastName") || "").trim();
  const title = String(formData.get("title") || "").trim();
  const role = String(formData.get("role") || "teacher");
  if (role !== "teacher" && role !== "admin") return { ok: false, error: "Invalid role." };
  await db.user.update({ where: { id: profile.userId }, data: { firstName, lastName, title } });
  await db.staffProfile.update({ where: { id: profileId }, data: { role: role as any } });
  await auditLog({ schoolId, userId: session.id, action: "staff.update", entity: "StaffProfile", entityId: profileId, detail: `${firstName} ${lastName} (${role})` });
  return { ok: true, message: "Staff updated." };
}
