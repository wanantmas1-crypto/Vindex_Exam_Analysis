"use server";

import { redirect } from "next/navigation";
import { authenticate, createSession, clearSession } from "@/lib/auth";

export type LoginState = { error?: string };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const identifier = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const next = String(formData.get("next") || "/dashboard");

  if (!identifier || !password) return { error: "Email/phone and password are required." };

  const user = await authenticate(identifier, password);
  if (!user) return { error: "Invalid credentials, or account not approved." };

  await createSession(user);
  redirect(next.startsWith("/") ? next : "/dashboard");
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}
