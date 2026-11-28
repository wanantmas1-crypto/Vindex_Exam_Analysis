"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { parseImportFile, asString } from "@/lib/import-utils";
import { guardianImportRowSchema } from "@/lib/validators";
import { auditLog } from "@/lib/audit";

export type PreviewRow = { row: number; name: string; phone: string; email: string; learnerAdmissionNo: string; relationship: string; status: "ok"|"error"|"skip"; message?: string };
export type ImportState = { imported: number; skipped: number; failed: number; errors: { row: number; message: string }[]; done: boolean; dryRun: boolean; reportCsv?: string; previewRows?: PreviewRow[] };

export async function importGuardiansAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const session = await getSession();
  if (!session) return { imported: 0, skipped: 0, failed: 0, errors: [{ row: 0, message: "Unauthorized" }], done: true, dryRun: false };
  if (session.role !== "admin") return { imported: 0, skipped: 0, failed: 0, errors: [{ row: 0, message: "Only admins can import guardians." }], done: true, dryRun: false };

  const file = formData.get("file") as File | null;
  const csv = String(formData.get("csv") || "");
  const dryRun = String(formData.get("intent") || "") === "preview" || String(formData.get("dryRun") || "") === "1";
  const duplicateStrategy = String(formData.get("duplicateStrategy") || "update") === "skip" ? "skip" : "update";
  const { rows, errors } = await parseImportFile(file, csv);
  let imported = 0, skipped = 0; const rowErrors = [...errors]; const previewRows: PreviewRow[] = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]; const rowNum = i + 2;
    const name = asString(r, "name", "guardianname", "fullname");
    const phone = asString(r, "phone", "phonenumber", "mobile");
    const email = asString(r, "email");
    const relationship = asString(r, "relationship", "relation");
    const learnerAdmissionNo = asString(r, "learnerAdmissionNo", "learneradmissionno", "admissionno", "admission_no");
    const parsed = guardianImportRowSchema.safeParse({ name, phone, email });
    if (!parsed.success) { rowErrors.push({ row: rowNum, message: parsed.error.issues.map((x) => x.message).join("; ") }); previewRows.push({ row: rowNum, name, phone, email, learnerAdmissionNo, relationship, status: "error", message: parsed.error.issues.map(x=>x.message).join("; ") }); continue; }
    (r as any).__parsed = { ...parsed.data, relationship, learnerAdmissionNo };
    previewRows.push({ row: rowNum, name: parsed.data.name, phone: parsed.data.phone, email: parsed.data.email || "", learnerAdmissionNo, relationship, status: "ok" });
  }

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]; const p = (r as any).__parsed; if (!p) continue; const rowNum = i + 2;
    try {
      const existing = await db.guardian.findUnique({ where: { schoolId_phone: { schoolId: session.schoolId, phone: p.phone } } });
      if (existing && duplicateStrategy === "skip") { skipped++; const pr=previewRows.find(x=>x.row===rowNum); if(pr){pr.status="skip"; pr.message="Duplicate skipped";} continue; }
      let guardianId = existing?.id;
      if (!dryRun) {
        const g = await db.guardian.upsert({ where: { schoolId_phone: { schoolId: session.schoolId, phone: p.phone } }, update: { name: p.name, email: p.email || "", ...(p.relationship ? { relationship: p.relationship } : {}) }, create: { schoolId: session.schoolId, name: p.name, phone: p.phone, email: p.email || "", relationship: p.relationship || "" } });
        guardianId = g.id;
      }
      if (p.learnerAdmissionNo) {
        const learner = await db.learner.findFirst({ where: { schoolId: session.schoolId, admissionNo: p.learnerAdmissionNo } });
        if (learner && guardianId && !dryRun) await db.guardian.update({ where: { id: guardianId }, data: { learners: { connect: { id: learner.id } } } });
        if (!learner) { rowErrors.push({ row: rowNum, message: `Learner ${p.learnerAdmissionNo} not found for linking` }); const pr=previewRows.find(x=>x.row===rowNum); if(pr) pr.message=(pr.message?pr.message+"; ":"")+"Learner not found"; }
      }
      imported++;
    } catch (e: any) { rowErrors.push({ row: rowNum, message: e.message || "Database error" }); const pr=previewRows.find(x=>x.row===rowNum); if(pr){pr.status="error"; pr.message=e.message||"Database error";} }
  }
  if (!dryRun) await auditLog({ schoolId: session.schoolId, userId: session.id, action: "import.guardians", detail: `imported=${imported} skipped=${skipped} errors=${rowErrors.length}` });
  const reportHeader = "row,message\n"; const reportBody = rowErrors.map(e => `${e.row},"${String(e.message).replace(/"/g,'""')}"`).join("\n");
  return { imported, skipped, failed: rowErrors.length, errors: rowErrors.slice(0, 100), done: true, dryRun, reportCsv: reportHeader + reportBody, previewRows: previewRows.slice(0, 50) };
}
