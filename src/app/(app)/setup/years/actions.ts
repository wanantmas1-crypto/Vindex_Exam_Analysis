"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { auditLog } from "@/lib/audit";

export type SimpleState = { ok: boolean; error?: string; fieldErrors?: Record<string, string>; message?: string };

export async function createYearAction(_prev: SimpleState, formData: FormData): Promise<SimpleState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const year = Number(formData.get("year"));
  if (!Number.isFinite(year) || year < 2000 || year > 2100) return { ok: false, error: "Enter a valid year.", fieldErrors: { year: "Invalid year." } };
  const startDateRaw = String(formData.get("startDate") || "").trim();
  const endDateRaw = String(formData.get("endDate") || "").trim();
  let startDate: Date | null = null;
  let endDate: Date | null = null;
  if (startDateRaw) startDate = new Date(startDateRaw);
  if (endDateRaw) endDate = new Date(endDateRaw);
  if (startDate && endDate && !(startDate < endDate)) return { ok: false, error: "Year start date must be before year end date." };
  await db.academicYear.upsert({
    where: { schoolId_year: { schoolId: session.schoolId, year } },
    update: { isCurrent: true, startDate: startDateRaw ? startDate : null, endDate: endDateRaw ? endDate : null },
    create: { schoolId: session.schoolId, year, isCurrent: true, startDate: startDateRaw ? startDate : null, endDate: endDateRaw ? endDate : null },
  });
  await db.academicYear.updateMany({ where: { schoolId: session.schoolId, year: { not: year } }, data: { isCurrent: false } });
  await auditLog({ schoolId: session.schoolId, userId: session.id, action: "year.upsert", entity: "AcademicYear", detail: String(year) });
  return { ok: true, message: "Year saved successfully." };
}

export async function updateYearDatesAction(_prev: SimpleState, formData: FormData): Promise<SimpleState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const id = Number(formData.get("id"));
  if (!Number.isFinite(id)) return { ok: false, error: "Invalid year." };
  const startDateRaw = String(formData.get("startDate") || "").trim();
  const endDateRaw = String(formData.get("endDate") || "").trim();
  let startDate: Date | null = null;
  let endDate: Date | null = null;
  if (startDateRaw) startDate = new Date(startDateRaw);
  if (endDateRaw) endDate = new Date(endDateRaw);
  if (startDate && endDate && !(startDate < endDate)) return { ok: false, error: "Year start date must be before year end date." };
  const year = await db.academicYear.findFirst({ where: { id, schoolId: session.schoolId } });
  if (!year) return { ok: false, error: "Year not found." };
  await db.academicYear.update({ where: { id }, data: { startDate: startDateRaw ? startDate : null, endDate: endDateRaw ? endDate : null } });
  await auditLog({ schoolId: session.schoolId, userId: session.id, action: "year.updateDates", entity: "AcademicYear", detail: String(year.year) });
  return { ok: true, message: "Year dates saved successfully." };
}

export async function promoteLearnersAction(_prev: SimpleState, formData: FormData): Promise<SimpleState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const currentYear = await db.academicYear.findFirst({ where: { schoolId: session.schoolId, isCurrent: true } });
  if (!currentYear) return { ok: false, error: "No current academic year set." };
  if (!currentYear.endDate) return { ok: false, error: "Set the current year's end date before promoting." };
  if (new Date(currentYear.endDate) > new Date()) return { ok: false, error: "Cannot promote until the academic year end date has passed." };
  const nextYear = await db.academicYear.findFirst({ where: { schoolId: session.schoolId, year: currentYear.year + 1 } });
  if (!nextYear) return { ok: false, error: `Create academic year ${currentYear.year + 1} first.` };
  // Find all enrolments in current year classes
  const currentClasses = await db.classGroup.findMany({ where: { schoolId: session.schoolId, academicYearId: currentYear.id }, include: { enrolments: { include: { learner: true } } } });
  let promoted = 0, graduated = 0, skipped = 0;
  for (const cls of currentClasses) {
    if (cls.grade === 9) {
      // Graduate all learners in grade 9
      for (const enr of cls.enrolments) {
        if (enr.learner.status === 'active') {
          await db.learner.update({ where: { id: enr.learnerId }, data: { status: 'graduated' } });
          graduated++;
        }
      }
    } else if (cls.grade === 7 || cls.grade === 8) {
      const nextGrade = cls.grade + 1;
      const nextClass = await db.classGroup.findFirst({ where: { schoolId: session.schoolId, academicYearId: nextYear.id, grade: nextGrade, stream: cls.stream } });
      if (!nextClass) { skipped += cls.enrolments.length; continue; }
      for (const enr of cls.enrolments) {
        if (enr.learner.status !== 'active') continue;
        const exists = await db.enrolment.findFirst({ where: { learnerId: enr.learnerId, classGroupId: nextClass.id } });
        if (!exists) {
          await db.enrolment.create({ data: { learnerId: enr.learnerId, classGroupId: nextClass.id } });
          promoted++;
        }
      }
    }
  }
  await auditLog({ schoolId: session.schoolId, userId: session.id, action: "learners.promote", entity: "AcademicYear", detail: `${currentYear.year}->${nextYear.year} promoted:${promoted} graduated:${graduated} skipped:${skipped}` });
  return { ok: true, message: `Promotion complete. Promoted: ${promoted}, Graduated (Grade 9): ${graduated}, Skipped (no next class found): ${skipped}.` };
}

const termSchema = z.object({ academicYearId: z.coerce.number().int().positive(), number: z.coerce.number().int().min(1).max(3), startDate: z.string().min(1), endDate: z.string().min(1) });
export async function createTermAction(_prev: SimpleState, formData: FormData): Promise<SimpleState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { ok: false, error: "Unauthorized." };
  const parsed = termSchema.safeParse({ academicYearId: formData.get("academicYearId"), number: formData.get("number"), startDate: String(formData.get("startDate")||""), endDate: String(formData.get("endDate")||"") });
  if (!parsed.success) return { ok: false, error: "Please fill all term fields correctly." };
  const year = await db.academicYear.findFirst({ where: { id: parsed.data.academicYearId, schoolId: session.schoolId } });
  if (!year) return { ok: false, error: "Academic year not found." };
  const start = new Date(parsed.data.startDate); const end = new Date(parsed.data.endDate);
  if (!(start < end)) return { ok: false, error: "Start date must be before end date.", fieldErrors: { endDate: "End date must be after start date." } };
  await db.term.upsert({ where: { academicYearId_number: { academicYearId: parsed.data.academicYearId, number: parsed.data.number } }, update: { startDate: start, endDate: end }, create: { academicYearId: parsed.data.academicYearId, number: parsed.data.number, startDate: start, endDate: end } });
  await auditLog({ schoolId: session.schoolId, userId: session.id, action: "term.upsert", entity: "Term", detail: `${year.year}-T${parsed.data.number}` });
  return { ok: true, message: "Term saved." };
}
