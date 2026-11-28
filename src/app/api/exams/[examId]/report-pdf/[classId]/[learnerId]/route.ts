import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { gradeScore, DEFAULT_BANDS } from "@/lib/cbe/grading";
import { buildClassSheet } from "@/lib/cbe/sheet";
import { buildReportPdf } from "@/lib/report-pdf";

export async function GET(_req: Request, { params }: { params: Promise<{ examId: string; classId: string; learnerId: string }> }) {
  const session = await getSession();
  if (!session) return apiError(401, "Unauthorized", "UNAUTHORIZED");
  const { examId, classId, learnerId } = await params;
  const eId = Number(examId), cId = Number(classId), lId = Number(learnerId);
  const [exam, cls, learner, school] = await Promise.all([
    db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId }, include: { term: { include: { academicYear: true } } } }),
    db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } }),
    db.learner.findFirst({ where: { id: lId, schoolId: session.schoolId } }),
    db.school.findUnique({ where: { id: session.schoolId } }),
  ]);
  if (!exam || !cls || !learner || !school) return apiError(404, "Not found", "NOT_FOUND");
  const papers = await db.examPaper.findMany({ where: { examId: eId, grade: cls.grade }, include: { learningArea: true }, orderBy: { learningArea: { name: "asc" } } });
  const learnerIds = cls.enrolments.map((e:any)=>e.learnerId);
  const paperIds = papers.map(p=>p.id);
  const [scores, comment, classTeacherAssign] = await Promise.all([
    paperIds.length && learnerIds.length ? db.score.findMany({ where: { paperId: { in: paperIds }, learnerId: { in: learnerIds } } }) : Promise.resolve([]),
    db.reportComment.findUnique({ where: { examId_learnerId: { examId: eId, learnerId: lId } } }).catch(()=>null),
    db.teachingAssignment.findFirst({ where: { schoolId: session.schoolId, classGroupId: cId }, include: { teacher: true } }).catch(()=>null),
  ]);
  const scoreMap: Record<string, number|null|undefined> = {};
  for (const s of scores) scoreMap[`${s.learnerId}:${papers.find(p=>p.id===s.paperId)?.learningArea.code}`] = s.status === "absent" ? null : s.rawScore == null ? undefined : Number(s.rawScore);
  const learners = cls.enrolments.map((e:any)=>({ id:e.learner.id, admissionNo:e.learner.admissionNo, name:[e.learner.surname,e.learner.firstName,e.learner.lastName].filter(Boolean).join(" ") }));
  const sheet = buildClassSheet({ learners, papers: papers.map(p=>({ code:p.learningArea.code, maxScore:Number(p.maxScore), countsForTotal:p.learningArea.countsForTotal, weight:Number(p.weight) })), scores: scoreMap, bands: DEFAULT_BANDS, withRank: true, useWeights: exam.useWeights });
  const my = sheet.find((r:any)=>r.learner.id===lId);
  const myScores = scores.filter((s:any)=>s.learnerId===lId);
  const sm = new Map(myScores.map((s:any)=>[s.paperId,s]));
  const rows = papers.map(p => { const s:any = sm.get(p.id); const g = s && s.status !== "absent" && s.rawScore != null ? gradeScore(Number(s.rawScore), Number(p.maxScore), DEFAULT_BANDS) : null; return { area:p.learningArea.name, raw:s?.status==="absent"?"AB":s?.rawScore==null?"—":String(s.rawScore), max:String(p.maxScore), pct:g?`${g.roundedPct}%`:"—", grade:g?.code||(s?.status==="absent"?"AB":"—"), desc:g?.band.descriptor||"—", points:g?.points??0, countsForTotal: p.learningArea.countsForTotal }; });
  const counted = papers.filter(p=>p.learningArea.countsForTotal).length;
  const graded = rows.filter(r=>r.grade!=="—" && r.grade!=="AB").length;
  const pdf = await buildReportPdf([{ school: { name: school.name, motto: school.motto, address: school.address, logoUrl: school.logoUrl }, exam: { name: exam.name, termLabel: `Term ${exam.term.number} ${exam.term.academicYear.year}`, classLabel: `Grade ${cls.grade} ${cls.stream}` }, learner: { name: [learner.surname,learner.firstName,learner.lastName].filter(Boolean).join(" "), admissionNo: learner.admissionNo, assessmentNo: learner.admissionNo }, classTeacher: classTeacherAssign ? `${classTeacherAssign.teacher.firstName} ${classTeacherAssign.teacher.lastName}`.trim() : null, rows, totalPoints: rows.reduce((a,r)=>a+(r.countsForTotal?r.points:0),0), maxPoints: counted*8, subjectsGraded: graded, countedSubjects: counted, rank: my?.rank ?? null, rankedCount: sheet.filter((r:any)=>r.complete).length, teacherComment: comment?.teacherComment, principalComment: comment?.principalComment, generatedOn: new Date().toLocaleDateString(), provisional: !my?.complete }]);
  return new NextResponse(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="report-${learner.admissionNo}-exam-${eId}.pdf"` } });
}
