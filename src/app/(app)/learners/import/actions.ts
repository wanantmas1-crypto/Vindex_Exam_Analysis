"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { parseImportFile, asString } from "@/lib/import-utils";
import { learnerImportRowSchema } from "@/lib/validators";

export type ImportState = { imported: number; failed: number; errors: { row: number; message: string }[]; done: boolean };

export async function importLearnersAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const session = await getSession();
  if (!session) return { imported: 0, failed: 0, errors: [{ row: 0, message: "Unauthorized" }], done: true };
  if (session.role !== "admin") return { imported: 0, failed: 0, errors: [{ row: 0, message: "Only admins can import learners." }], done: true };

  const file = formData.get("file") as File | null;
  const csv = String(formData.get("csv") || "");
  const { rows, errors } = await parseImportFile(file, csv);
  let imported = 0; const rowErrors = [...errors];

  rows.forEach((r, i) => {
    const rowNum = i + 2; // approximate with header
    const admissionNo = asString(r, "admissionNo", "admissionno", "admission_no", "admission", "admno");
    const firstName = asString(r, "firstName", "firstname", "first_name");
    const surname = asString(r, "surname", "lastnamefamily"); // flexible
    const lastName = asString(r, "lastName", "lastname", "last_name", "othernames");
    const genderRaw = asString(r, "gender", "sex").toUpperCase();
    const gender = genderRaw === "M" || genderRaw === "F" ? genderRaw : genderRaw === "" ? null : "INVALID";
    const parsed = learnerImportRowSchema.safeParse({ admissionNo, firstName, surname, lastName, gender: gender === "INVALID" ? null : gender });
    if (!parsed.success) {
      rowErrors.push({ row: rowNum, message: parsed.error.issues.map((x) => x.message).join("; ") });
      return;
    }
    if (gender === "INVALID") rowErrors.push({ row: rowNum, message: "Gender must be M or F (ignored)" });
    (r as any).__parsed = parsed.data;
  });

  for (let i = 0; i < rows.length; i++) {
    const p = (rows[i] as any).__parsed;
    if (!p) continue;
    try {
      await db.learner.upsert({
        where: { schoolId_admissionNo: { schoolId: session.schoolId, admissionNo: p.admissionNo } },
        update: { firstName: p.firstName, surname: p.surname || "", lastName: p.lastName || "", gender: p.gender as any },
        create: { schoolId: session.schoolId, admissionNo: p.admissionNo, firstName: p.firstName, surname: p.surname || "", lastName: p.lastName || "", gender: p.gender as any },
      });
      imported++;
    } catch (e: any) {
      rowErrors.push({ row: i + 2, message: e.message || "Database error" });
    }
  }

  return { imported, failed: rowErrors.length, errors: rowErrors.slice(0, 100), done: true };
}
