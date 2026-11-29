"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession, hashPassword } from "@/lib/auth";
import { redirect } from "next/navigation";

export type CreateSchoolState = { ok: boolean; error?: string; fieldErrors?: Record<string, string> };

const schema = z.object({
  schoolName: z.string().min(1, "School name required").max(120),
  knecCode: z.string().max(50).optional().default(""),
  level: z.enum(["junior", "senior"]).default("junior"),
  adminEmail: z.string().email("Valid email required").optional().or(z.literal("")),
  adminUsername: z.string().min(3).max(30).optional().or(z.literal("")),
  adminPassword: z.string().min(8, "Password must be at least 8 characters").optional().or(z.literal("")),
  adminFirstName: z.string().max(60).optional().default(""),
  adminLastName: z.string().max(60).optional().default(""),
});

export async function createSchoolAction(_prev: CreateSchoolState, formData: FormData): Promise<CreateSchoolState> {
  const session = await getSession();
  if (!session?.isSuperuser) return { ok: false, error: "Unauthorized." };

  const raw = {
    schoolName: String(formData.get("schoolName") || "").trim(),
    knecCode: String(formData.get("knecCode") || "").trim(),
    level: String(formData.get("level") || "junior"),
    adminEmail: String(formData.get("adminEmail") || "").trim().toLowerCase(),
    adminUsername: String(formData.get("adminUsername") || "").trim().toLowerCase(),
    adminPassword: String(formData.get("adminPassword") || ""),
    adminFirstName: String(formData.get("adminFirstName") || "").trim(),
    adminLastName: String(formData.get("adminLastName") || "").trim(),
  };
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fe = parsed.error.flatten().fieldErrors;
    return {
      ok: false,
      error: "Please fix the form.",
      fieldErrors: {
        schoolName: fe.schoolName?.[0] || "",
        knecCode: fe.knecCode?.[0] || "",
        adminEmail: fe.adminEmail?.[0] || "",
        adminUsername: fe.adminUsername?.[0] || "",
        adminPassword: fe.adminPassword?.[0] || "",
      },
    };
  }
  const data = parsed.data;

  // If any admin field is provided, require email, username, password
  const wantsAdmin = Boolean(data.adminEmail || data.adminUsername || data.adminPassword || data.adminFirstName || data.adminLastName);
  if (wantsAdmin) {
    if (!data.adminEmail || !data.adminUsername || !data.adminPassword) {
      return { ok: false, error: "To create an admin, provide email, username, and password (min 8 chars)." };
    }
    const existing = await db.user.findFirst({ where: { OR: [{ email: data.adminEmail }, { username: data.adminUsername }] } });
    if (existing) return { ok: false, error: "A user with that email or username already exists." };
  }

  const school = await db.school.create({
    data: { name: data.schoolName, knecCode: data.knecCode || "", level: data.level as "junior" | "senior" },
  });

  if (wantsAdmin && data.adminEmail && data.adminUsername && data.adminPassword) {
    const passwordHash = await hashPassword(data.adminPassword);
    const user = await db.user.create({
      data: {
        email: data.adminEmail,
        username: data.adminUsername,
        passwordHash,
        firstName: data.adminFirstName || "",
        lastName: data.adminLastName || "",
        isActive: true,
        isSuperuser: false,
      },
    });
    await db.staffProfile.create({
      data: {
        userId: user.id,
        schoolId: school.id,
        role: "admin",
        isApproved: true,
      },
    });
  }

  redirect("/superadmin");
}