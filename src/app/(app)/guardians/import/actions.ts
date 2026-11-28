"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { parseImportFile, asString } from "@/lib/import-utils";
import { guardianImportRowSchema } from "@/lib/validators";

export type ImportState = { imported: number; failed: number; errors: { row: number; message: string }[]; done: boolean };

export async function importGuardiansAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const session = await getSession();
  if (!session) return { imported: 0, failed: 0, errors: [{ row: 0, message: "Unauthorized" }], done: true };
  if (session.role !== "admin") return { imported: 0, failed: 0, errors: [{ row: 0, message: "Only admins can import guardians." }], done: true };

  const file = formData.get("file") as File | null;
  const csv = String(formData.get("csv") || "");
  const { rows, errors } = await parseImportFile(file, csv);
  let imported = 0; const rowErrors = [...errors];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const rowNum = i + 2;
    const name = asString(r, "name", "guardianname", "fullname");
    const phone = asString(r, "phone", "phonenumber", "mobile");
    const email = asString(r, "email");
    const learnerAdmissionNo = asString(r, "learnerAdmissionNo", "learneradmissionno", "admissionno", "admission_no");
    const parsed = guardianImportRowSchema.safeParse({ name, phone, email });
    if (!parsed.success) { rowErrors.push({ row: rowNum, message: parsed.error.issues.map((x) => x.message).join("; ") }); continue; }
    try {
      const g = await db.guardian.upsert({
        where: { schoolId_phone: { schoolId: session.schoolId, phone: parsed.data.phone } },
        update: { name: parsed.data.name, email: parsed.data.email || "" },
        create: { schoolId: session.schoolId, name: parsed.data.name, phone: parsed.data.phone, email: parsed.data.email || "" },
      });
      if (learnerAdmissionNo) {
        const learner = await db.learner.findFirst({ where: { schoolId: session.schoolId, admissionNo: learnerAdmissionNo } });
        if (learner) await db.guardian.update({ where: { id: g.id }, data: { learners: { connect: { id: learner.id } } } });
        else rowErrors.push({ row: rowNum, message: `Guardian imported, but learner ${learnerAdmissionNo} not found for linking` });
      }
      imported++;
    } catch (e: any) {
      rowErrors.push({ row: rowNum, message: e.message || "Database error" });
    }
  }
  return { imported, failed: rowErrors.length, errors: rowErrors.slice(0, 100), done: true };
}
