"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { parseImportFile, asString } from "@/lib/import-utils";
import { learnerImportRowSchema } from "@/lib/validators";
import { auditLog } from "@/lib/audit";

export type PreviewRow = { row: number; admissionNo: string; name: string; gender: string; grade: string; stream: string; year: string; status: "ok" | "error" | "skip"; message?: string };
export type ImportState = { imported: number; skipped: number; failed: number; errors: { row: number; message: string }[]; done: boolean; dryRun: boolean; reportCsv?: string; previewRows?: PreviewRow[] };

export async function importLearnersAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const session = await getSession();
  if (!session) return { imported: 0, skipped: 0, failed: 0, errors: [{ row: 0, message: "Unauthorized" }], done: true, dryRun: false };
  if (session.role !== "admin") return { imported: 0, skipped: 0, failed: 0, errors: [{ row: 0, message: "Only admins can import learners." }], done: true, dryRun: false };

  const file = formData.get("file") as File | null;
  const csv = String(formData.get("csv") || "");
  const dryRun = String(formData.get("intent") || "") === "preview" || String(formData.get("dryRun") || "") === "1";
  const duplicateStrategy = String(formData.get("duplicateStrategy") || "update") === "skip" ? "skip" : "update";
  const { rows, errors } = await parseImportFile(file, csv);
  let imported = 0, skipped = 0; const rowErrors = [...errors]; const previewRows: PreviewRow[] = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const rowNum = i + 2;
    const admissionNo = asString(r, "admissionNo", "admissionno", "admission_no", "admission", "admno");
    const firstName = asString(r, "firstName", "firstname", "first_name");
    const surname = asString(r, "surname");
    const lastName = asString(r, "lastName", "lastname", "last_name", "othernames");
    const genderRaw = asString(r, "gender", "sex").toUpperCase();
    const gender = genderRaw === "M" || genderRaw === "F" ? genderRaw : genderRaw === "" ? null : "INVALID";
    const grade = asString(r, "grade"); const stream = asString(r, "stream").toUpperCase(); const year = asString(r, "year", "academicyear");
    const parsed = learnerImportRowSchema.safeParse({ admissionNo, firstName, surname, lastName, gender: gender === "INVALID" ? null : gender });
    if (!parsed.success) { rowErrors.push({ row: rowNum, message: parsed.error.issues.map((x) => x.message).join("; ") }); previewRows.push({ row: rowNum, admissionNo, name: [surname, firstName].filter(Boolean).join(" "), gender: genderRaw, grade, stream, year, status: "error", message: parsed.error.issues.map(x=>x.message).join("; ") }); continue; }
    if (gender === "INVALID") rowErrors.push({ row: rowNum, message: "Gender must be M or F (ignored)" });
    (r as any).__parsed = { ...parsed.data, grade, stream, year };
    previewRows.push({ row: rowNum, admissionNo: parsed.data.admissionNo, name: [parsed.data.surname, parsed.data.firstName, parsed.data.lastName].filter(Boolean).join(" "), gender: parsed.data.gender || "", grade, stream, year, status: "ok" });
  }

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const p = (r as any).__parsed;
    if (!p) continue;
    const rowNum = i + 2;
    try {
      const existing = await db.learner.findUnique({ where: { schoolId_admissionNo: { schoolId: session.schoolId, admissionNo: p.admissionNo } } });
      if (existing && duplicateStrategy === "skip") { skipped++; const pr = previewRows.find(x=>x.row===rowNum); if(pr){pr.status="skip"; pr.message="Duplicate skipped";} continue; }
      let learnerId = existing?.id;
      if (!dryRun) {
        const learner = await db.learner.upsert({
          where: { schoolId_admissionNo: { schoolId: session.schoolId, admissionNo: p.admissionNo } },
          update: { firstName: p.firstName, surname: p.surname || "", lastName: p.lastName || "", gender: p.gender as any },
          create: { schoolId: session.schoolId, admissionNo: p.admissionNo, firstName: p.firstName, surname: p.surname || "", lastName: p.lastName || "", gender: p.gender as any },
        });
        learnerId = learner.id;
      }
      const grade = Number(p.grade); const stream = String(p.stream || "").toUpperCase(); const year = Number(p.year);
      if (learnerId && grade && stream) {
        const yearRec = year ? await db.academicYear.findFirst({ where: { schoolId: session.schoolId, year } }) : await db.academicYear.findFirst({ where: { schoolId: session.schoolId, isCurrent: true } });
        const cls = yearRec ? await db.classGroup.findFirst({ where: { schoolId: session.schoolId, academicYearId: yearRec.id, grade, stream } }) : null;
        if (cls && !dryRun) await db.enrolment.upsert({ where: { learnerId_classGroupId: { learnerId, classGroupId: cls.id } }, update: {}, create: { learnerId, classGroupId: cls.id } });
        if (!cls) { rowErrors.push({ row: rowNum, message: `Class G${grade}${stream}${year?` ${year}`:""} not found for enrolment` }); const pr=previewRows.find(x=>x.row===rowNum); if(pr) pr.message=(pr.message?pr.message+"; ":"")+"Class not found for enrolment"; }
      }
      imported++;
    } catch (e: any) {
      rowErrors.push({ row: rowNum, message: e.message || "Database error" });
      const pr=previewRows.find(x=>x.row===rowNum); if(pr){pr.status="error"; pr.message=e.message||"Database error";}
    }
  }

  if (!dryRun) await auditLog({ schoolId: session.schoolId, userId: session.id, action: "import.learners", detail: `imported=${imported} skipped=${skipped} errors=${rowErrors.length}` });
  const reportHeader = "row,message\n";
  const reportBody = rowErrors.map(e => `${e.row},"${String(e.message).replace(/"/g,'""')}"`).join("\n");
  return { imported, skipped, failed: rowErrors.length, errors: rowErrors.slice(0, 100), done: true, dryRun, reportCsv: reportHeader + reportBody, previewRows: previewRows.slice(0, 50) };
}
