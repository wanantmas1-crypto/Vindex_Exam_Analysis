import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { gradeScore, DEFAULT_BANDS } from "@/lib/cbe/grading";
import { buildClassSheet } from "@/lib/cbe/sheet";
import { buildReportPdf } from "@/lib/report-pdf";

export async function GET(_req: Request, { params }: { params: Promise<{ examId: string; classId: string }> }) {
  const session = await getSession();
  if (!session) return apiError(401, "Unauthorized", "UNAUTHORIZED");
  const { examId, classId } = await params;
  const eId = Number(examId), cId = Number(classId);
  const [exam, cls, school] = await Promise.all([
    db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId }, include: { term: { include: { academicYear: true } } } }),
    db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } }),
    db.school.findUnique({ where: { id: session.schoolId } }),
  ]);
  if (!exam || !cls || !school) return apiError(404, "Not found", "NOT_FOUND");
  const learners = cls.enrolments.map((e:any)=>e.learner).sort((a:any,b:any)=>`${a.surname} ${a.firstName}`.localeCompare(`${b.surname} ${b.firstName}`));
  const papers = await db.examPaper.findMany({ where: { examId: eId, grade: cls.grade }, include: { learningArea: true }, orderBy: { learningArea: { name: "asc" } } });
  const learnerIds = learners.map((l:any)=>l.id); const paperIds = papers.map(p=>p.id);
  const [scores, comments, classTeacherAssign] = await Promise.all([
    paperIds.length && learnerIds.length ? db.score.findMany({ where: { paperId: { in: paperIds }, learnerId: { in: learnerIds } } }) : Promise.resolve([]),
    learnerIds.length ? db.reportComment.findMany({ where: { examId: eId, learnerId: { in: learnerIds } } }) : Promise.resolve([]),
    db.teachingAssignment.findFirst({ where: { schoolId: session.schoolId, classGroupId: cId }, include: { teacher: true } }).catch(()=>null),
  ]);
  const scoreMap: Record<string, number|null|undefined> = {};
  for (const s of scores) scoreMap[`${s.learnerId}:${papers.find(p=>p.id===s.paperId)?.learningArea.code}`] = s.status === "absent" ? null : s.rawScore == null ? undefined : Number(s.rawScore);
  const sheetLearners = learners.map((l:any)=>({ id:l.id, admissionNo:l.admissionNo, name:[l.surname,l.firstName,l.lastName].filter(Boolean).join(" ") }));
  const sheet = buildClassSheet({ learners: sheetLearners, papers: papers.map(p=>({ code:p.learningArea.code, maxScore:Number(p.maxScore), countsForTotal:p.learningArea.countsForTotal, weight:Number(p.weight) })), scores: scoreMap, bands: DEFAULT_BANDS, withRank: true, useWeights: exam.useWeights });
  const rankMap = new Map(sheet.map((r:any)=>[r.learner.id, r]));
  const rankedCount = sheet.filter((r:any)=>r.complete).length;
  const commentMap = new Map(comments.map((c:any)=>[c.learnerId,c]));
  const classTeacher = classTeacherAssign ? `${classTeacherAssign.teacher.firstName} ${classTeacherAssign.teacher.lastName}`.trim() : null;
  const counted = papers.filter(p=>p.learningArea.countsForTotal).length;
  const reports = learners.map((learner:any) => {
    const sm = new Map(scores.filter((s:any)=>s.learnerId===learner.id).map((s:any)=>[s.paperId,s]));
    const rows = papers.map(p => { const s:any = sm.get(p.id); const g = s && s.status !== "absent" && s.rawScore != null ? gradeScore(Number(s.rawScore), Number(p.maxScore), DEFAULT_BANDS) : null; return { area:p.learningArea.name, raw:s?.status==="absent"?"AB":s?.rawScore==null?"—":String(s.rawScore), max:String(p.maxScore), pct:g?`${g.roundedPct}%`:"—", grade:g?.code||(s?.status==="absent"?"AB":"—"), desc:g?.band.descriptor||"—", points:g?.points??0, countsForTotal: p.learningArea.countsForTotal }; });
    const c = commentMap.get(learner.id);
    const sr: any = rankMap.get(learner.id);
    const graded = rows.filter(r=>r.grade!=="—" && r.grade!=="AB").length;
    return { school: { name: school.name, motto: school.motto, address: school.address, logoUrl: school.logoUrl }, exam: { name: exam.name, termLabel: `Term ${exam.term.number} ${exam.term.academicYear.year}`, classLabel: `Grade ${cls.grade} ${cls.stream}` }, learner: { name: [learner.surname,learner.firstName,learner.lastName].filter(Boolean).join(" "), admissionNo: learner.admissionNo, assessmentNo: learner.admissionNo }, classTeacher, rows, totalPoints: rows.reduce((a,r)=>a+(r.countsForTotal?r.points:0),0), maxPoints: counted*8, subjectsGraded: graded, countedSubjects: counted, rank: sr?.rank ?? null, rankedCount, teacherComment: c?.teacherComment, principalComment: c?.principalComment, generatedOn: new Date().toLocaleDateString(), provisional: !sr?.complete };
  });
  const pdf = await buildReportPdf(reports);
  return new NextResponse(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="reports-exam-${eId}-class-${cId}.pdf"` } });
}
