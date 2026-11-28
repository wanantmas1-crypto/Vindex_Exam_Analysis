"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { auditLog } from "@/lib/audit";

export type SimpleState = { ok: boolean; error?: string; fieldErrors?: Record<string, string>; message?: string };
const schema = z.object({ role: z.string().min(1), label: z.string().min(1, "Label required").max(80), text: z.string().min(1, "Text required").max(500) });

export async function addCommentAction(_prev: SimpleState, formData: FormData): Promise<SimpleState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const parsed = schema.safeParse({ role: String(formData.get("role") || "teacher"), label: String(formData.get("label") || "").trim(), text: String(formData.get("text") || "").trim() });
  if (!parsed.success) { const fe = parsed.error.flatten().fieldErrors; return { ok: false, error: "Please fix fields.", fieldErrors: { label: fe.label?.[0] || "", text: fe.text?.[0] || "" } }; }
  await db.commentBank.create({ data: { schoolId: session.schoolId, role: parsed.data.role, label: parsed.data.label, text: parsed.data.text } });
  await auditLog({ schoolId: session.schoolId, userId: session.id, action: "comment_bank.create", entity: "CommentBank", detail: parsed.data.label });
  return { ok: true, message: "Comment added." };
}
