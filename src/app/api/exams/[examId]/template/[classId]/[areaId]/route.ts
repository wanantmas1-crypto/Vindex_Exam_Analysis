import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ examId: string; classId: string; areaId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { examId, classId, areaId } = await params;
  const eId = Number(examId), cId = Number(classId), aId = Number(areaId);
  const cls = await db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } });
  const area = await db.learningArea.findFirst({ where: { id: aId, schoolId: session.schoolId } });
  if (!cls || !area) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const learners = cls.enrolments.map((e:any)=>e.learner).sort((a:any,b:any)=>`${a.surname} ${a.firstName}`.localeCompare(`${b.surname} ${b.firstName}`));
  const lines = ["admissionNo,name,raw", ...learners.map((l:any)=>`${l.admissionNo},"${[l.surname,l.firstName,l.lastName].filter(Boolean).join(" ").replace(/"/g,'""')}",`)];
  return new NextResponse(lines.join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="marks-template-G${cls.grade}${cls.stream}-${area.code}.csv"` } });
}
