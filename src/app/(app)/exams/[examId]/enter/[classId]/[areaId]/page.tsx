import { notFound, redirect } from "next/navigation";
import * as XLSX from "xlsx";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { gradeScore } from "@/lib/cbe/grading";
import { canEnterMarks } from "@/lib/permissions";
import { MarkAutosave } from "./autosave";

export const metadata = { title: "Enter Marks" };

function scoreLabel(status: string, raw: unknown) {
  if (status === "absent") return "AB";
  if (raw === null || raw === undefined || raw === "") return "—";
  return String(raw);
}

async function saveMarks(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session) redirect("/login");
  const paperId = Number(formData.get("paperId"));
  const examId = Number(formData.get("examId"));
  const classId = Number(formData.get("classId"));
  const areaId = Number(formData.get("areaId"));
  const exam = await db.exam.findFirst({ where: { id: examId, schoolId: session.schoolId } });
  if (!exam || exam.isLocked) redirect(`/exams/${examId}/enter/${classId}/${areaId}?error=locked`);
  if (!(await canEnterMarks(session, classId, areaId))) redirect(`/exams/${examId}/enter/${classId}/${areaId}?error=forbidden`);
  const paper = await db.examPaper.findUnique({ where: { id: paperId } });
  const maxScore = Number(paper?.maxScore ?? 100);
  const learnerIds = formData.getAll("learnerId").map((v) => Number(v));
  const submission = await db.submission.findUnique({ where: { paperId_classGroupId: { paperId, classGroupId: classId } } });
  for (const lid of learnerIds) {
    const status = String(formData.get(`status_${lid}`) || "present") === "absent" ? "absent" : "present";
    const rawStr = String(formData.get(`score_${lid}`) ?? "").trim();
    if (status === "present" && rawStr !== "") {
      const n = Number(rawStr);
      if (!Number.isFinite(n) || n < 0 || n > maxScore) redirect(`/exams/${examId}/enter/${classId}/${areaId}?error=invalid`);
    }
    const rawScore = status === "absent" || rawStr === "" ? null : rawStr;
    const existing = await db.score.findUnique({ where: { paperId_learnerId: { paperId, learnerId: lid } } });
    const oldLabel = existing ? scoreLabel(existing.status, existing.rawScore) : "—";
    const newLabel = scoreLabel(status, rawScore);
    const score = await db.score.upsert({
      where: { paperId_learnerId: { paperId, learnerId: lid } },
      update: { status, rawScore: rawScore as any, enteredById: session.id, version: { increment: existing ? 1 : 0 } },
      create: { paperId, learnerId: lid, status, rawScore: rawScore as any, enteredById: session.id },
    });
    if (oldLabel !== newLabel) {
      await db.scoreAudit.create({ data: { scoreId: score.id, oldLabel, newLabel, afterSubmission: !!submission?.submittedAt, changedById: session.id } });
    }
  }
  if (submission?.submittedAt) {
    await db.submission.update({ where: { id: submission.id }, data: { corrections: { increment: 1 }, lastCorrectionAt: new Date() } });
  }
  redirect(`/exams/${examId}/enter/${classId}/${areaId}?saved=1`);
}

async function submitMarks(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session) redirect("/login");
  const paperId = Number(formData.get("paperId"));
  const examId = Number(formData.get("examId"));
  const classId = Number(formData.get("classId"));
  const areaId = Number(formData.get("areaId"));
  const exam = await db.exam.findFirst({ where: { id: examId, schoolId: session.schoolId } });
  if (!exam || exam.isLocked) redirect(`/exams/${examId}/enter/${classId}/${areaId}?error=locked`);
  if (!(await canEnterMarks(session, classId, areaId))) redirect(`/exams/${examId}/enter/${classId}/${areaId}?error=forbidden`);
  await db.submission.upsert({
    where: { paperId_classGroupId: { paperId, classGroupId: classId } },
    update: { submittedAt: new Date(), submittedById: session.id },
    create: { paperId, classGroupId: classId, submittedAt: new Date(), submittedById: session.id },
  });
  redirect(`/exams/${examId}/enter/${classId}/${areaId}?submitted=1`);
}

async function importMarks(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session) redirect("/login");
  const paperId = Number(formData.get("paperId"));
  const examId = Number(formData.get("examId"));
  const classId = Number(formData.get("classId"));
  const areaId = Number(formData.get("areaId"));
  if (!(await canEnterMarks(session, classId, areaId))) redirect(`/exams/${examId}/enter/${classId}/${areaId}?error=forbidden`);
  const file = formData.get("file") as File | null;
  if (!file || !file.size) redirect(`/exams/${examId}/enter/${classId}/${areaId}`);
  let rows: any[] = [];
  const name = (file.name || "").toLowerCase();
  if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
    const buf = Buffer.from(await file.arrayBuffer());
    const wb = XLSX.read(buf, { type: "buffer" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    rows = XLSX.utils.sheet_to_json(ws, { defval: "" });
  } else {
    const text = await file.text();
    const lines = text.replace(/\r\n/g,"\n").split("\n").map(l=>l.trim()).filter(Boolean);
    const header = lines[0]?.split(",").map(h=>h.trim().toLowerCase()) || [];
    const start = header.includes("admissionno") || header.includes("admission_no") ? 1 : 0;
    for (let i=start;i<lines.length;i++) {
      const cols = lines[i].split(",").map(c=>c.trim());
      if (start===1) { const obj:any={}; header.forEach((h,idx)=>obj[h]=cols[idx]||""); rows.push(obj); }
      else rows.push({ admissionno: cols[0]||"", raw: cols[1]||"" });
    }
  }
  for (const r of rows) {
    const admissionNo = String(r.admissionNo || r.admissionno || r.admission_no || r.admission || "").trim();
    const rawVal = String(r.raw ?? r.mark ?? r.score ?? "").trim();
    if (!admissionNo) continue;
    const learner = await db.learner.findFirst({ where: { schoolId: session.schoolId, admissionNo } });
    if (!learner) continue;
    const status = rawVal.toUpperCase() === "AB" || rawVal.toUpperCase() === "ABSENT" ? "absent" : "present";
    const rawScore = status === "absent" || rawVal === "" ? null : rawVal;
    await db.score.upsert({ where: { paperId_learnerId: { paperId, learnerId: learner.id } }, update: { status, rawScore: rawScore as any, enteredById: session.id }, create: { paperId, learnerId: learner.id, status, rawScore: rawScore as any, enteredById: session.id } });
  }
  redirect(`/exams/${examId}/enter/${classId}/${areaId}?saved=1`);
}

export default async function EnterMarksPage({ params, searchParams }: { params: Promise<{ examId: string; classId: string; areaId: string }>; searchParams: Promise<{ saved?: string; submitted?: string; error?: string }> }) {
  const { examId, classId, areaId } = await params;
  const { saved, submitted, error: errParam } = await searchParams;
  const session = await getSession();
  const eId = Number(examId), cId = Number(classId), aId = Number(areaId);
  if (!session) notFound();
  let exam: any, cls: any, area: any, paper: any, submission: any = null, learners: any[] = [], scores: any[] = [], error = "";
  try {
    [exam, cls, area] = await Promise.all([
      db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId } }),
      db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: true } } } }),
      db.learningArea.findFirst({ where: { id: aId, schoolId: session.schoolId } }),
    ]);
    if (!exam || !cls || !area) notFound();
    paper = await db.examPaper.findFirst({ where: { examId: eId, learningAreaId: aId, grade: cls.grade } });
    if (!paper) paper = await db.examPaper.create({ data: { examId: eId, learningAreaId: aId, grade: cls.grade, maxScore: 100 } });
    learners = cls.enrolments.map((e: any) => e.learner).sort((a: any,b: any)=>`${a.surname} ${a.firstName}`.localeCompare(`${b.surname} ${b.firstName}`));
    [scores, submission] = await Promise.all([
      db.score.findMany({ where: { paperId: paper.id, learnerId: { in: learners.map((l:any)=>l.id) } } }),
      db.submission.findUnique({ where: { paperId_classGroupId: { paperId: paper.id, classGroupId: cId } } }),
    ]);
  } catch (e: any) { error = e.message; }
  const scoreByLearner = new Map(scores.map((s:any)=>[s.learnerId, s]));
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Mark Entry</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{area?.name} — Grade {cls?.grade} {cls?.stream}</h1>
      <p className="mt-2 text-muted">{exam?.name} · Max score {String(paper?.maxScore ?? 100)}</p>
      {saved && <div className="mt-4 rounded-xl border border-success/20 bg-success/10 p-4 text-sm text-success">Marks saved.</div>}
      {submitted && <div className="mt-4 rounded-xl border border-success/20 bg-success/10 p-4 text-sm text-success">Marks submitted.</div>}
      {errParam === "locked" && <div className="mt-4 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm">Exam is locked. Unlock it before editing marks.</div>}
      {errParam === "forbidden" && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">You are not assigned to enter marks for this class/learning area.</div>}
      {errParam === "invalid" && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">Some marks are invalid. Check that scores are between 0 and the paper max score.</div>}
      {submission?.submittedAt && <div className="mt-4 rounded-xl border border-primary/20 bg-primary-soft/40 p-4 text-sm">Submitted {new Date(submission.submittedAt).toLocaleString()}{submission.corrections ? ` · ${submission.corrections} correction(s)` : ""}</div>}
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <div className="mt-4"><MarkAutosave examId={eId} classId={cId} areaId={aId} /></div>
      <form id="marks-form" action={saveMarks} className="mt-2 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
        <input type="hidden" name="paperId" value={paper?.id ?? ""} />
        <input type="hidden" name="examId" value={eId} /><input type="hidden" name="classId" value={cId} /><input type="hidden" name="areaId" value={aId} />
        <table className="w-full min-w-[680px] text-sm">
          <thead className="bg-bg/60 text-left text-muted"><tr><th className="px-3 py-3">Learner</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Raw mark</th><th className="px-3 py-3">Grade</th></tr></thead>
          <tbody>
            {learners.map((l:any) => {
              const s = scoreByLearner.get(l.id);
              const raw = s?.rawScore == null ? "" : String(s.rawScore);
              const g = raw !== "" && s?.status !== "absent" ? gradeScore(raw, Number(paper.maxScore)) : null;
              return (
                <tr key={l.id} className="border-t border-border">
                  <td className="px-3 py-2 font-medium">{[l.surname,l.firstName,l.lastName].filter(Boolean).join(" ")}<input type="hidden" name="learnerId" value={l.id} /></td>
                  <td className="px-3 py-2"><select name={`status_${l.id}`} defaultValue={s?.status || "present"} className="h-9 rounded-lg border border-border bg-bg/40 px-2"><option value="present">Present</option><option value="absent">Absent</option></select></td>
                  <td className="px-3 py-2"><input name={`score_${l.id}`} defaultValue={raw} className="h-9 w-28 rounded-lg border border-border bg-bg/40 px-2" inputMode="decimal" /></td>
                  <td className="px-3 py-2 text-muted">{s?.status === "absent" ? "AB" : g ? `${g.code} (${g.roundedPct}%)` : "—"}</td>
                </tr>
              );
            })}
            {!learners.length && <tr><td className="px-4 py-8 text-center text-muted" colSpan={4}>No learners enrolled in this class. Add/enroll learners to this class in Classes (Setup) so they appear here.</td></tr>}
          </tbody>
        </table>
        <div className="flex flex-wrap gap-3 border-t border-border p-4">
          <button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Save marks</button>
          <button formAction={submitMarks} className="h-11 rounded-xl border border-border bg-surface px-5 text-sm font-semibold hover:bg-surface-alt">Submit marks</button>
        </div>
      </form>
      <form action={importMarks} className="mt-4 rounded-2xl border border-border bg-surface p-4 shadow-sm flex flex-wrap items-end gap-3">
        <input type="hidden" name="paperId" value={paper?.id ?? ""} /><input type="hidden" name="examId" value={eId} /><input type="hidden" name="classId" value={cId} /><input type="hidden" name="areaId" value={aId} />
        <div><label className="mb-1 block text-xs text-muted">Import marks CSV/XLSX (admissionNo,raw)</label><input type="file" name="file" accept=".csv,text/csv,.xlsx,.xls" className="text-sm" /></div>
        <button className="h-10 rounded-xl border border-border bg-bg/40 px-4 text-sm font-semibold hover:bg-surface-alt">Import file</button>
        <a href={`/api/exams/${eId}/template/${cId}/${aId}`} className="h-10 inline-flex items-center rounded-xl border border-border bg-bg/40 px-4 text-sm font-semibold hover:bg-surface-alt">CSV template</a>
        <a href={`/api/exams/${eId}/template-xlsx/${cId}/${aId}`} className="h-10 inline-flex items-center rounded-xl border border-border bg-bg/40 px-4 text-sm font-semibold hover:bg-surface-alt">XLSX template</a>
      </form>
    </div>
  );
}
