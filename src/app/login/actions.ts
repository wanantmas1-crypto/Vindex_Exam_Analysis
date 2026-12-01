"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { authenticate, createSession, clearSession } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { auditLog } from "@/lib/audit";

export type LoginState = { error?: string; fieldErrors?: { email?: string; password?: string } };

const loginSchema = z.object({
  email: z.string().trim().min(1, "Email or phone is required."),
  password: z.string().min(1, "Password is required."),
  next: z.string().optional().default("/dashboard"),
});

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") || ""),
    password: String(formData.get("password") || ""),
    next: String(formData.get("next") || "/dashboard"),
  });
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return { error: "Please fix the highlighted fields.", fieldErrors: { email: flat.email?.[0], password: flat.password?.[0] } };
  }
  const { email: identifier, password, next } = parsed.data;
  const rl = rateLimit(`login:${identifier.trim().toLowerCase()}`, 5, 15 * 60 * 1000);
  if (!rl.ok) return { error: `Too many attempts. Try again in ${rl.retryAfterSec}s.` };

  const user = await authenticate(identifier, password);
  if (!user) {
    try { await auditLog({ action: "auth.login_failed", entity: "User", entityId: identifier.trim().toLowerCase(), detail: "invalid credentials or not approved" }); } catch {}
    return { error: "Invalid credentials, or account not approved." };
  }

  await createSession(user);
  let dest = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  if (user.isSuperuser && (dest === "/dashboard" || dest === "")) dest = "/superadmin";
  redirect(dest);
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}
