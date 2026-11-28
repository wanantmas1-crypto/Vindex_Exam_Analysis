import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { buildClassSheet } from "@/lib/cbe/sheet";
import { DEFAULT_BANDS } from "@/lib/cbe/grading";

export async function GET(_req: Request, { params }: { params: Promise<{ examId: string; classId: string }> }) {
  const session = await getSession();
  if (!session) return apiError(401, "Unauthorized", "UNAUTHORIZED");
  const { examId, classId } = await params;
  const eId = Number(examId), cId = Number(classId);
  const exam = await db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId } });
  const cls = await db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } });
  if (!exam || !cls) return apiError(404, "Not found", "NOT_FOUND");
  const papers = await db.examPaper.findMany({ where: { examId: eId, grade: cls.grade }, include: { learningArea: true }, orderBy: { learningArea: { name: "asc" } } });
  const paperIds = papers.map(p => p.id);
  const learnerIds = cls.enrolments.map((e: any) => e.learnerId);
  const scores = paperIds.length && learnerIds.length ? await db.score.findMany({ where: { paperId: { in: paperIds }, learnerId: { in: learnerIds } } }) : [];
  const scoreMap: Record<string, number | null | undefined> = {};
  for (const s of scores) scoreMap[`${s.learnerId}:${papers.find(p=>p.id===s.paperId)?.learningArea.code}`] = s.status === "absent" ? null : s.rawScore == null ? undefined : Number(s.rawScore);
  const learners = cls.enrolments.map((e: any) => e.learner).sort((a:any,b:any)=>`${a.surname} ${a.firstName}`.localeCompare(`${b.surname} ${b.firstName}`)).map((l:any)=>({ id:l.id, admissionNo:l.admissionNo, name:[l.surname,l.firstName,l.lastName].filter(Boolean).join(" ") }));
  const rows = buildClassSheet({ learners, papers: papers.map(p=>({ code:p.learningArea.code, maxScore:Number(p.maxScore), countsForTotal:p.learningArea.countsForTotal, weight:Number(p.weight) })), scores: scoreMap, bands: DEFAULT_BANDS, withRank: true, useWeights: exam.useWeights });
  const header = ["Rank","Admission No","Name", ...papers.map(p=>p.learningArea.code), "Total Points", "Max Points"];
  const lines = [header.join(",")];
  for (const r of rows) {
    const vals = [r.rank ?? "", r.learner.admissionNo, `"${r.learner.name.replace(/"/g,'""')}"`, ...papers.map(p=>{ const c=r.cells[p.learningArea.code]; return c?.state==="graded"?c.raw:c?.state==="absent"?"AB":""; }), r.summary.totalPoints, r.summary.maxPoints];
    lines.push(vals.join(","));
  }
  return new NextResponse(lines.join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="exam-${eId}-class-${cId}-sheet.csv"` } });
}
