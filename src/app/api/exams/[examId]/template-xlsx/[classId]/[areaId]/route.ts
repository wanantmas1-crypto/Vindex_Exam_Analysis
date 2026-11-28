import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-auth";
import * as XLSX from "xlsx";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ examId: string; classId: string; areaId: string }> }) {
  const session = await getSession();
  if (!session) return apiError(401, "Unauthorized", "UNAUTHORIZED");
  const { classId, areaId } = await params;
  const cId = Number(classId), aId = Number(areaId);
  const cls = await db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } });
  const area = await db.learningArea.findFirst({ where: { id: aId, schoolId: session.schoolId } });
  if (!cls || !area) return apiError(404, "Not found", "NOT_FOUND");
  const learners = cls.enrolments.map((e:any)=>e.learner).sort((a:any,b:any)=>`${a.surname} ${a.firstName}`.localeCompare(`${b.surname} ${b.firstName}`));
  const data = learners.map((l:any)=>({ admissionNo: l.admissionNo, name: [l.surname,l.firstName,l.lastName].filter(Boolean).join(" "), raw: "" }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Marks");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  return new NextResponse(buf, { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="marks-template-G${cls.grade}${cls.stream}-${area.code}.xlsx"` } });
}
