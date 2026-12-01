"use server";
import crypto from "crypto";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";

export type ForgotState = { ok?: boolean; message?: string; error?: string };

export async function forgotPasswordAction(_prev: ForgotState, formData: FormData): Promise<ForgotState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  if (!email) return { error: "Email is required." };
  const rl = rateLimit(`forgot:${email}`, 3, 15 * 60 * 1000);
  if (!rl.ok) return { error: `Too many attempts. Try again in ${rl.retryAfterSec}s.` };
  const user = await db.user.findUnique({ where: { email } });
  // Always return success message to avoid leaking which emails exist
  if (!user || !user.isActive) {
    return { ok: true, message: "If an account exists for that email, a reset link has been sent." };
  }
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  await db.passwordResetToken.create({
    data: { userId: user.id, tokenHash, expiresAt },
  });
  const appUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const resetUrl = `${appUrl.replace(/\/$/, "")}/reset-password?token=${token}`;
  await sendEmail({
    to: email,
    subject: "Reset your Vindex password",
    html: `<p>Hi ${user.firstName || "there"},</p><p>Click the link below to reset your password (expires in 1 hour):</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>If you didn't request this, you can ignore this email.</p>`,
    text: `Reset your password: ${resetUrl} (expires in 1 hour). If you didn't request this, ignore this email.`,
  });
  return { ok: true, message: "If an account exists for that email, a reset link has been sent." };
}
