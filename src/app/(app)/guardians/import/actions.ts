"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { parseImportFile, asString } from "@/lib/import-utils";
import { guardianImportRowSchema } from "@/lib/validators";

export type ImportState = { imported: number; skipped: number; failed: number; errors: { row: number; message: string }[]; done: boolean; dryRun: boolean; reportCsv?: string };

export async function importGuardiansAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const session = await getSession();
  if (!session) return { imported: 0, skipped: 0, failed: 0, errors: [{ row: 0, message: "Unauthorized" }], done: true, dryRun: false };
  if (session.role !== "admin") return { imported: 0, skipped: 0, failed: 0, errors: [{ row: 0, message: "Only admins can import guardians." }], done: true, dryRun: false };

  const file = formData.get("file") as File | null;
  const csv = String(formData.get("csv") || "");
  const dryRun = String(formData.get("intent") || "") === "preview" || String(formData.get("dryRun") || "") === "1";
  const duplicateStrategy = String(formData.get("duplicateStrategy") || "update") === "skip" ? "skip" : "update";
  const { rows, errors } = await parseImportFile(file, csv);
  let imported = 0, skipped = 0; const rowErrors = [...errors];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const rowNum = i + 2;
    const name = asString(r, "name", "guardianname", "fullname");
    const phone = asString(r, "phone", "phonenumber", "mobile");
    const email = asString(r, "email");
    const relationship = asString(r, "relationship", "relation");
    const learnerAdmissionNo = asString(r, "learnerAdmissionNo", "learneradmissionno", "admissionno", "admission_no");
    const parsed = guardianImportRowSchema.safeParse({ name, phone, email });
    if (!parsed.success) { rowErrors.push({ row: rowNum, message: parsed.error.issues.map((x) => x.message).join("; ") }); continue; }
    try {
      const existing = await db.guardian.findUnique({ where: { schoolId_phone: { schoolId: session.schoolId, phone: parsed.data.phone } } });
      if (existing && duplicateStrategy === "skip") { skipped++; continue; }
      let guardianId = existing?.id;
      if (!dryRun) {
        const g = await db.guardian.upsert({
          where: { schoolId_phone: { schoolId: session.schoolId, phone: parsed.data.phone } },
          update: { name: parsed.data.name, email: parsed.data.email || "", ...(relationship ? { relationship } : {}) },
          create: { schoolId: session.schoolId, name: parsed.data.name, phone: parsed.data.phone, email: parsed.data.email || "", relationship: relationship || "" },
        });
        guardianId = g.id;
      }
      if (learnerAdmissionNo) {
        const learner = await db.learner.findFirst({ where: { schoolId: session.schoolId, admissionNo: learnerAdmissionNo } });
        if (learner && guardianId && !dryRun) await db.guardian.update({ where: { id: guardianId }, data: { learners: { connect: { id: learner.id } } } });
        if (!learner) rowErrors.push({ row: rowNum, message: `Learner ${learnerAdmissionNo} not found for linking` });
      }
      imported++;
    } catch (e: any) {
      rowErrors.push({ row: rowNum, message: e.message || "Database error" });
    }
  }
  const reportHeader = "row,message\n";
  const reportBody = rowErrors.map(e => `${e.row},"${String(e.message).replace(/"/g,'""')}"`).join("\n");
  return { imported, skipped, failed: rowErrors.length, errors: rowErrors.slice(0, 100), done: true, dryRun, reportCsv: reportHeader + reportBody };
}
