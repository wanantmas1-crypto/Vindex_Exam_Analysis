import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { gradeScore, DEFAULT_BANDS } from "@/lib/cbe/grading";
import { buildReportPdf } from "@/lib/report-pdf";

export async function GET(_req: Request, { params }: { params: Promise<{ examId: string; classId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { examId, classId } = await params;
  const eId = Number(examId), cId = Number(classId);
  const [exam, cls, school] = await Promise.all([
    db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId }, include: { term: { include: { academicYear: true } } } }),
    db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } }),
    db.school.findUnique({ where: { id: session.schoolId } }),
  ]);
  if (!exam || !cls || !school) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const learners = cls.enrolments.map((e:any)=>e.learner).sort((a:any,b:any)=>`${a.surname} ${a.firstName}`.localeCompare(`${b.surname} ${b.firstName}`));
  const papers = await db.examPaper.findMany({ where: { examId: eId, grade: cls.grade }, include: { learningArea: true }, orderBy: { learningArea: { name: "asc" } } });
  const learnerIds = learners.map((l:any)=>l.id); const paperIds = papers.map(p=>p.id);
  const [scores, comments] = await Promise.all([
    paperIds.length && learnerIds.length ? db.score.findMany({ where: { paperId: { in: paperIds }, learnerId: { in: learnerIds } } }) : Promise.resolve([]),
    learnerIds.length ? db.reportComment.findMany({ where: { examId: eId, learnerId: { in: learnerIds } } }) : Promise.resolve([]),
  ]);
  const commentMap = new Map(comments.map((c:any)=>[c.learnerId,c]));
  const reports = learners.map((learner:any) => {
    const sm = new Map(scores.filter((s:any)=>s.learnerId===learner.id).map((s:any)=>[s.paperId,s]));
    const rows = papers.map(p => { const s:any = sm.get(p.id); const g = s && s.status !== "absent" && s.rawScore != null ? gradeScore(Number(s.rawScore), Number(p.maxScore), DEFAULT_BANDS) : null; return { area:p.learningArea.name, raw:s?.status==="absent"?"AB":s?.rawScore==null?"—":String(s.rawScore), max:String(p.maxScore), pct:g?`${g.roundedPct}%`:"—", grade:g?.code||(s?.status==="absent"?"AB":"—"), desc:g?.band.descriptor||"—", points:g?.points??0 }; });
    const c = commentMap.get(learner.id);
    return { school: { name: school.name, motto: school.motto, address: school.address, logoUrl: school.logoUrl }, exam: { name: exam.name, termLabel: `Term ${exam.term.number} ${exam.term.academicYear.year}`, classLabel: `Grade ${cls.grade} ${cls.stream}` }, learner: { name: [learner.surname,learner.firstName,learner.lastName].filter(Boolean).join(" "), admissionNo: learner.admissionNo }, rows, totalPoints: rows.reduce((a,r)=>a+r.points,0), maxPoints: papers.length*8, teacherComment: c?.teacherComment, principalComment: c?.principalComment };
  });
  const pdf = await buildReportPdf(reports);
  return new NextResponse(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename=\"reports-exam-${eId}-class-${cId}.pdf\"` } });
}
