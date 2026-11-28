import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { buildClassSheet } from "@/lib/cbe/sheet";
import { DEFAULT_BANDS } from "@/lib/cbe/grading";
import { buildTermReportPdf } from "@/lib/report-pdf";

export async function GET(_req: Request, { params }: { params: Promise<{ termId: string; classId: string; learnerId: string }> }) {
  const session = await getSession();
  if (!session) return apiError(401, "Unauthorized", "UNAUTHORIZED");
  const { termId, classId, learnerId } = await params;
  const tId = Number(termId), cId = Number(classId), lId = Number(learnerId);
  const [term, cls, learner, school] = await Promise.all([
    db.term.findFirst({ where: { id: tId, academicYear: { schoolId: session.schoolId } }, include: { academicYear: true } }),
    db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } }),
    db.learner.findFirst({ where: { id: lId, schoolId: session.schoolId } }),
    db.school.findUnique({ where: { id: session.schoolId } }),
  ]);
  if (!term || !cls || !learner || !school) return apiError(404, "Not found", "NOT_FOUND");
  const [exams, classTeacherAssign] = await Promise.all([
    db.exam.findMany({ where: { termId: tId, schoolId: session.schoolId }, orderBy: { createdAt: "asc" } }),
    db.teachingAssignment.findFirst({ where: { schoolId: session.schoolId, classGroupId: cId }, include: { teacher: true } }).catch(()=>null),
  ]);
  const classTeacher = classTeacherAssign ? `${classTeacherAssign.teacher.firstName} ${classTeacherAssign.teacher.lastName}`.trim() : null;
  const learners = (cls.enrolments || []).map((e:any)=>({ id:e.learner.id, admissionNo:e.learner.admissionNo, name:[e.learner.surname,e.learner.firstName,e.learner.lastName].filter(Boolean).join(" ") }));
  const examRows: any[] = [];
  for (const exam of exams) {
    const papers = await db.examPaper.findMany({ where: { examId: exam.id, grade: cls.grade }, include: { learningArea: true } });
    const paperIds = papers.map(p=>p.id); const learnerIds = learners.map((l:any)=>l.id);
    const scores = paperIds.length && learnerIds.length ? await db.score.findMany({ where: { paperId: { in: paperIds }, learnerId: { in: learnerIds } } }) : [];
    const scoreMap: Record<string, number | null | undefined> = {};
    for (const s of scores) scoreMap[`${s.learnerId}:${papers.find(p=>p.id===s.paperId)?.learningArea.code}`] = s.status === "absent" ? null : s.rawScore == null ? undefined : Number(s.rawScore);
    const sheet = buildClassSheet({ learners, papers: papers.map(p=>({ code:p.learningArea.code, maxScore:Number(p.maxScore), countsForTotal:p.learningArea.countsForTotal, weight:Number(p.weight) })), scores: scoreMap, bands: DEFAULT_BANDS, withRank: true, useWeights: exam.useWeights });
    const row = sheet.find((r:any)=>r.learner.id===lId);
    examRows.push({ name: exam.name, points: row?.summary.totalPoints ?? "—", max: row?.summary.maxPoints ?? "—", rank: row?.rank ?? "—" });
  }
  const latestExamId = exams[exams.length - 1]?.id;
  const comment = latestExamId ? await db.reportComment.findUnique({ where: { examId_learnerId: { examId: latestExamId, learnerId: lId } } }).catch(()=>null) : null;
  const totals = examRows.map(e=>typeof e.points==="number"?e.points:null).filter((n):n is number=>n!=null);
  const pdf = await buildTermReportPdf([{ school: { name: school.name, motto: school.motto, address: school.address, logoUrl: school.logoUrl }, termLabel: `Term ${term.number} ${term.academicYear.year}`, classLabel: `Grade ${cls.grade} ${cls.stream}`, learner: { name: [learner.surname,learner.firstName,learner.lastName].filter(Boolean).join(" "), admissionNo: learner.admissionNo, assessmentNo: learner.admissionNo }, classTeacher, exams: examRows, totalPoints: totals.length ? totals.reduce((a,b)=>a+b,0) : "—", avgPoints: totals.length ? (totals.reduce((a,b)=>a+b,0)/totals.length).toFixed(1) : "—", teacherComment: comment?.teacherComment, principalComment: comment?.principalComment, generatedOn: new Date().toLocaleDateString() }]);
  return new NextResponse(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="term-${tId}-learner-${lId}-report.pdf"` } });
}
