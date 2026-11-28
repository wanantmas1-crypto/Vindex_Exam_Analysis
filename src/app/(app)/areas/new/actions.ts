"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { assertAdmin } from "@/lib/permissions";
import { areaSchema } from "@/lib/validators";
import { redirect } from "next/navigation";

export type AreaFormState = { error?: string; fieldErrors?: Record<string, string> };

export async function createAreaAction(_prev: AreaFormState, formData: FormData): Promise<AreaFormState> {
  const session = assertAdmin(await getSession());
  const parsed = areaSchema.safeParse({
    code: String(formData.get("code") || "").trim().toUpperCase(),
    name: String(formData.get("name") || "").trim(),
    kind: "core",
  });
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return { error: "Please fix the highlighted fields.", fieldErrors: { code: flat.code?.[0] || "", name: flat.name?.[0] || "" } };
  }
  const { code, name } = parsed.data;
  const existing = await db.learningArea.findUnique({ where: { schoolId_code: { schoolId: session.schoolId, code } } });
  if (existing) return { error: `Learning area code ${code} already exists.`, fieldErrors: { code: "This code already exists." } };
  await db.learningArea.create({ data: { schoolId: session.schoolId, code, name } });
  redirect("/areas?created=1");
}
