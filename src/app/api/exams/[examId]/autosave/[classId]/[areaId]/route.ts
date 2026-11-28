import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { canEnterMarks } from "@/lib/permissions";
import { apiError } from "@/lib/api-auth";

function scoreLabel(status: string, raw: unknown) {
  if (status === "absent") return "AB";
  if (raw === null || raw === undefined || raw === "") return "—";
  return String(raw);
}

export async function POST(req: Request, { params }: { params: Promise<{ examId: string; classId: string; areaId: string }> }) {
  const session = await getSession();
  if (!session) return apiError(401, "Unauthorized", "UNAUTHORIZED");
  const { examId, classId, areaId } = await params;
  const eId = Number(examId), cId = Number(classId), aId = Number(areaId);
  if (!Number.isFinite(eId) || !Number.isFinite(cId) || !Number.isFinite(aId)) return apiError(400, "Invalid parameters", "INVALID_PARAMS");
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.marks)) return apiError(400, "Invalid payload", "INVALID_PAYLOAD");
  const exam = await db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId } });
  if (!exam) return apiError(404, "Not found", "NOT_FOUND");
  if (exam.isLocked) return apiError(423, "Exam locked", "EXAM_LOCKED");
  const cls = await db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId } });
  if (!cls) return apiError(404, "Not found", "NOT_FOUND");
  if (!(await canEnterMarks(session, cId, aId))) return apiError(403, "Forbidden", "FORBIDDEN");
  const paper = await db.examPaper.findFirst({ where: { examId: eId, learningAreaId: aId, grade: cls.grade } });
  if (!paper) return apiError(404, "Paper not found", "NOT_FOUND");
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
      if (!Number.isFinite(n) || n < 0 || n > maxScore) return apiError(400, `Invalid mark for learner ${learnerId}`, "INVALID_MARK");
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
