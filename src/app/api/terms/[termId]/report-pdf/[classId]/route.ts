import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { buildClassSheet } from "@/lib/cbe/sheet";
import { DEFAULT_BANDS } from "@/lib/cbe/grading";
import { buildTermReportPdf } from "@/lib/report-pdf";

export async function GET(_req: Request, { params }: { params: Promise<{ termId: string; classId: string }> }) {
  const session = await getSession();
  if (!session) return apiError(401, "Unauthorized", "UNAUTHORIZED");
  const { termId, classId } = await params;
  const tId = Number(termId), cId = Number(classId);
  const [term, cls, school] = await Promise.all([
    db.term.findFirst({ where: { id: tId, academicYear: { schoolId: session.schoolId } }, include: { academicYear: true } }),
    db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } }),
    db.school.findUnique({ where: { id: session.schoolId } }),
  ]);
  if (!term || !cls || !school) return apiError(404, "Not found", "NOT_FOUND");
  const [exams, classTeacherAssign] = await Promise.all([
    db.exam.findMany({ where: { termId: tId, schoolId: session.schoolId }, orderBy: { createdAt: "asc" } }),
    db.teachingAssignment.findFirst({ where: { schoolId: session.schoolId, classGroupId: cId }, include: { teacher: true } }).catch(()=>null),
  ]);
  const classTeacher = classTeacherAssign ? `${classTeacherAssign.teacher.firstName} ${classTeacherAssign.teacher.lastName}`.trim() : null;
  const learners = (cls.enrolments || []).map((e: any) => e.learner).sort((a:any,b:any)=>`${a.surname} ${a.firstName}`.localeCompare(`${b.surname} ${b.firstName}`));
  const perExam: Record<number, any[]> = {};
  for (const exam of exams) {
    const papers = await db.examPaper.findMany({ where: { examId: exam.id, grade: cls.grade }, include: { learningArea: true } });
    const paperIds = papers.map(p=>p.id); const learnerIds = learners.map((l:any)=>l.id);
    const scores = paperIds.length && learnerIds.length ? await db.score.findMany({ where: { paperId: { in: paperIds }, learnerId: { in: learnerIds } } }) : [];
    const scoreMap: Record<string, number | null | undefined> = {};
    for (const s of scores) scoreMap[`${s.learnerId}:${papers.find(p=>p.id===s.paperId)?.learningArea.code}`] = s.status === "absent" ? null : s.rawScore == null ? undefined : Number(s.rawScore);
    perExam[exam.id] = buildClassSheet({ learners: learners.map((l:any)=>({id:l.id, admissionNo:l.admissionNo, name:[l.surname,l.firstName,l.lastName].filter(Boolean).join(" ")})), papers: papers.map(p=>({code:p.learningArea.code,maxScore:Number(p.maxScore),countsForTotal:p.learningArea.countsForTotal,weight:Number(p.weight)})), scores: scoreMap, bands: DEFAULT_BANDS, withRank: true, useWeights: exam.useWeights });
  }
  const latestExamId = exams[exams.length - 1]?.id;
  const comments = latestExamId && learners.length ? await db.reportComment.findMany({ where: { examId: latestExamId, learnerId: { in: learners.map((l:any)=>l.id) } } }) : [];
  const commentMap = new Map(comments.map((c:any)=>[c.learnerId,c]));
  const reports = learners.map((l:any) => {
    const examRows = exams.map(ex => { const row = (perExam[ex.id]||[]).find((r:any)=>r.learner.id===l.id); return { name: ex.name, points: row?.summary.totalPoints ?? "—", max: row?.summary.maxPoints ?? "—", rank: row?.rank ?? "—" }; });
    const totals = examRows.map(e=>typeof e.points==="number"?e.points:null).filter((n):n is number=>n!=null);
    const c = commentMap.get(l.id);
    return { school: { name: school.name, motto: school.motto, address: school.address, logoUrl: school.logoUrl }, termLabel: `Term ${term.number} ${term.academicYear.year}`, classLabel: `Grade ${cls.grade} ${cls.stream}`, learner: { name: [l.surname,l.firstName,l.lastName].filter(Boolean).join(" "), admissionNo: l.admissionNo, assessmentNo: l.admissionNo }, classTeacher, exams: examRows, totalPoints: totals.length ? totals.reduce((a,b)=>a+b,0) : "—", avgPoints: totals.length ? (totals.reduce((a,b)=>a+b,0)/totals.length).toFixed(1) : "—", teacherComment: c?.teacherComment, principalComment: c?.principalComment, generatedOn: new Date().toLocaleDateString() };
  });
  const pdf = await buildTermReportPdf(reports);
  return new NextResponse(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="term-${tId}-class-${cId}-reports.pdf"` } });
}
