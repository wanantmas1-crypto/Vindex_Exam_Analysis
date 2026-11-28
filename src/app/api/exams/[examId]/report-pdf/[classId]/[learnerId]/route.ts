import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { gradeScore, DEFAULT_BANDS } from "@/lib/cbe/grading";
import { buildReportPdf } from "@/lib/report-pdf";

export async function GET(_req: Request, { params }: { params: Promise<{ examId: string; classId: string; learnerId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { examId, classId, learnerId } = await params;
  const eId = Number(examId), cId = Number(classId), lId = Number(learnerId);
  const [exam, cls, learner, school] = await Promise.all([
    db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId }, include: { term: { include: { academicYear: true } } } }),
    db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId } }),
    db.learner.findFirst({ where: { id: lId, schoolId: session.schoolId } }),
    db.school.findUnique({ where: { id: session.schoolId } }),
  ]);
  if (!exam || !cls || !learner || !school) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const papers = await db.examPaper.findMany({ where: { examId: eId, grade: cls.grade }, include: { learningArea: true }, orderBy: { learningArea: { name: "asc" } } });
  const scores = await db.score.findMany({ where: { paperId: { in: papers.map(p=>p.id) }, learnerId: lId } });
  const comment = await db.reportComment.findUnique({ where: { examId_learnerId: { examId: eId, learnerId: lId } } }).catch(()=>null);
  const sm = new Map(scores.map((s:any)=>[s.paperId,s]));
  const rows = papers.map(p => { const s:any = sm.get(p.id); const g = s && s.status !== "absent" && s.rawScore != null ? gradeScore(Number(s.rawScore), Number(p.maxScore), DEFAULT_BANDS) : null; return { area:p.learningArea.name, raw:s?.status==="absent"?"AB":s?.rawScore==null?"—":String(s.rawScore), max:String(p.maxScore), pct:g?`${g.roundedPct}%`:"—", grade:g?.code||(s?.status==="absent"?"AB":"—"), desc:g?.band.descriptor||"—", points:g?.points??0 }; });
  const pdf = await buildReportPdf([{ school: { name: school.name, motto: school.motto, address: school.address, logoUrl: school.logoUrl }, exam: { name: exam.name, termLabel: `Term ${exam.term.number} ${exam.term.academicYear.year}`, classLabel: `Grade ${cls.grade} ${cls.stream}` }, learner: { name: [learner.surname,learner.firstName,learner.lastName].filter(Boolean).join(" "), admissionNo: learner.admissionNo }, rows, totalPoints: rows.reduce((a,r)=>a+r.points,0), maxPoints: papers.length*8, teacherComment: comment?.teacherComment, principalComment: comment?.principalComment }]);
  return new NextResponse(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="report-${learner.admissionNo}-exam-${eId}.pdf"` } });
}
