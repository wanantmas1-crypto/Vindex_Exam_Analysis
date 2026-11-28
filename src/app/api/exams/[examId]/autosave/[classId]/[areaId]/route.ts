import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { canEnterMarks } from "@/lib/permissions";

function scoreLabel(status: string, raw: unknown) {
  if (status === "absent") return "AB";
  if (raw === null || raw === undefined || raw === "") return "—";
  return String(raw);
}

export async function POST(req: Request, { params }: { params: Promise<{ examId: string; classId: string; areaId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { examId, classId, areaId } = await params;
  const eId = Number(examId), cId = Number(classId), aId = Number(areaId);
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.marks)) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  const exam = await db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId } });
  if (!exam) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (exam.isLocked) return NextResponse.json({ error: "Exam locked" }, { status: 423 });
  const cls = await db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId } });
  if (!cls) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!(await canEnterMarks(session, cId, aId))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const paper = await db.examPaper.findFirst({ where: { examId: eId, learningAreaId: aId, grade: cls.grade } });
  if (!paper) return NextResponse.json({ error: "Paper not found" }, { status: 404 });
  const maxScore = Number(paper.maxScore ?? 100);
  const submission = await db.submission.findUnique({ where: { paperId_classGroupId: { paperId: paper.id, classGroupId: cId } } });
  let saved = 0;
  for (const m of body.marks) {
    const learnerId = Number(m.learnerId);
    if (!learnerId) continue;
    const status = m.status === "absent" ? "absent" : "present";
    const rawStr = String(m.raw ?? "").trim();
    if (status === "present" && rawStr !== "") {
      const n = Number(rawStr);
      if (!Number.isFinite(n) || n < 0 || n > maxScore) return NextResponse.json({ error: `Invalid mark for learner ${learnerId}` }, { status: 400 });
    }
    const rawScore = status === "absent" || rawStr === "" ? null : rawStr;
    const existing = await db.score.findUnique({ where: { paperId_learnerId: { paperId: paper.id, learnerId } } });
    const oldLabel = existing ? scoreLabel(existing.status, existing.rawScore) : "—";
    const newLabel = scoreLabel(status, rawScore);
    const score = await db.score.upsert({
      where: { paperId_learnerId: { paperId: paper.id, learnerId } },
      update: { status, rawScore: rawScore as any, enteredById: session.id, version: { increment: existing ? 1 : 0 } },
      create: { paperId: paper.id, learnerId, status, rawScore: rawScore as any, enteredById: session.id },
    });
    if (oldLabel !== newLabel) {
      await db.scoreAudit.create({ data: { scoreId: score.id, oldLabel, newLabel, afterSubmission: !!submission?.submittedAt, changedById: session.id } });
      saved++;
    }
  }
  if (saved > 0 && submission?.submittedAt) {
    await db.submission.update({ where: { id: submission.id }, data: { corrections: { increment: 1 }, lastCorrectionAt: new Date() } });
  }
  return NextResponse.json({ ok: true, saved, at: new Date().toISOString() });
}
