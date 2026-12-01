"use server";
import crypto from "crypto";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { createSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { rateLimit } from "@/lib/rate-limit";
import { auditLog } from "@/lib/audit";

export type SendOtpState = { ok?: boolean; message?: string; error?: string; email?: string };
export type VerifyOtpState = { error?: string };

export async function sendLoginOtpAction(_prev: SendOtpState, formData: FormData): Promise<SendOtpState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  if (!email) return { error: "Email is required." };
  const rl = rateLimit(`otp-send:${email}`, 3, 10 * 60 * 1000);
  if (!rl.ok) return { error: `Too many attempts. Try again in ${rl.retryAfterSec}s.`, email };
  const user = await db.user.findFirst({ where: { email, isActive: true } });
  if (!user) {
    return { ok: true, message: "If an account exists for that email, a code has been sent.", email };
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const codeHash = crypto.createHash("sha256").update(code).digest("hex");
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min
  await db.loginOtp.create({ data: { email, codeHash, expiresAt } });
  await sendEmail({
    to: email,
    subject: "Your Vindex login code",
    html: `<p>Your login code is: <b>${code}</b></p><p>It expires in 10 minutes.</p>`,
    text: `Your login code is: ${code} (expires in 10 minutes).`,
  });
  return { ok: true, message: "If an account exists for that email, a code has been sent.", email };
}

export async function verifyLoginOtpAction(_prev: VerifyOtpState, formData: FormData): Promise<VerifyOtpState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const code = String(formData.get("code") || "").trim();
  const next = String(formData.get("next") || "/dashboard");
  if (!email || !code) return { error: "Email and code are required." };
  const rl = rateLimit(`otp-verify:${email}`, 5, 10 * 60 * 1000);
  if (!rl.ok) return { error: `Too many attempts. Try again in ${rl.retryAfterSec}s.` };
  const codeHash = crypto.createHash("sha256").update(code).digest("hex");
  const record = await db.loginOtp.findFirst({
    where: { email, codeHash, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!record) {
    try { await auditLog({ action: "auth.otp_verify_failed", entity: "User", entityId: email, detail: "invalid or expired code" }); } catch {}
    return { error: "Invalid or expired code." };
  }
  await db.loginOtp.update({ where: { id: record.id }, data: { usedAt: new Date() } });
  const user = await db.user.findFirst({ where: { email, isActive: true }, include: { profile: true } });
  if (!user) return { error: "Account not found." };
  // Build session similar to authenticate
  if (user.isSuperuser) {
    const schoolId = user.profile?.schoolId ?? 0;
    await createSession({
      id: user.id,
      email: user.email,
      name: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
      role: (user.profile?.role as "admin" | "teacher") ?? "admin",
      schoolId,
      isSuperuser: true,
    });
    const dest = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
    redirect(user.isSuperuser && (dest === "/dashboard" || dest === "") ? "/superadmin" : dest);
  }
  if (user.profile && user.profile.isApproved) {
    const school = await db.school.findUnique({ where: { id: user.profile.schoolId }, select: { isFrozen: true } });
    if (school?.isFrozen) return { error: "Your school account is frozen. Contact support." };
    await createSession({
      id: user.id,
      email: user.email,
      name: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
      role: user.profile.role as "admin" | "teacher",
      schoolId: user.profile.schoolId,
      isSuperuser: false,
    });
    const dest = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
    redirect(dest);
  }
  // Handle invite linking (same as authenticate)
  const invite = await db.staffInvite.findFirst({ where: { email: user.email.toLowerCase(), acceptedAt: null }, orderBy: { createdAt: "asc" } });
  if (invite) {
    const school = await db.school.findUnique({ where: { id: invite.schoolId }, select: { isFrozen: true } });
    if (school?.isFrozen) return { error: "Your school account is frozen. Contact support." };
    await db.staffProfile.create({ data: { userId: user.id, schoolId: invite.schoolId, role: invite.role, isApproved: true } });
    await db.staffInvite.update({ where: { id: invite.id }, data: { acceptedAt: new Date(), userId: user.id } });
    const profile = await db.staffProfile.findUnique({ where: { userId: user.id } });
    if (profile && profile.isApproved) {
      await createSession({
        id: user.id,
        email: user.email,
        name: [user.firstName || invite.firstName, user.lastName || invite.lastName].filter(Boolean).join(" ") || user.email,
        role: profile.role as "admin" | "teacher",
        schoolId: profile.schoolId,
        isSuperuser: false,
      });
      redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
    }
  }
  return { error: "Account not approved. Contact your admin." };
}
