import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { gradeScore, DEFAULT_BANDS } from "@/lib/cbe/grading";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Result" };
export const instant = false;
const secret = new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret-change-me");

async function getParent() {
  const jar = await cookies();
  const token = jar.get("vx_parent")?.value;
  if (!token) return null;
  try { const { payload } = await jwtVerify(token, secret); return payload as any; } catch { return null; }
}

export default async function ParentResultPage({ params }: { params: Promise<{ examId: string; learnerId: string }> }) {
  const parent = await getParent();
  if (!parent) redirect("/parents");
  const { examId, learnerId } = await params;
  const eId = Number(examId), lId = Number(learnerId);
  let learner: any, exam: any, school: any, cls: any, papers: any[] = [], scores: any[] = [], error = "";
  try {
    const guardian = await db.guardian.findUnique({ where: { id: parent.gid }, include: { learners: true } });
    if (!guardian || !guardian.learners.some((l: any) => l.id === lId)) notFound();
    learner = guardian.learners.find((l: any) => l.id === lId);
    exam = await db.exam.findFirst({ where: { id: eId, schoolId: guardian.schoolId }, include: { term: { include: { academicYear: true } } } });
    school = await db.school.findUnique({ where: { id: guardian.schoolId } });
    if (!exam) notFound();
    const enrol = await db.enrolment.findFirst({ where: { learnerId: lId }, include: { classGroup: true }, orderBy: { classGroupId: "desc" } });
    cls = enrol?.classGroup;
    const release = await db.resultRelease.findFirst({ where: { examId: eId, classGroupId: cls?.id } });
    if (!release) return <main className="min-h-screen bg-bg px-4 py-10"><div className="mx-auto max-w-3xl rounded-2xl border border-border bg-surface p-8">Results not released yet.</div></main>;
    papers = await db.examPaper.findMany({ where: { examId: eId, grade: cls.grade }, include: { learningArea: true }, orderBy: { learningArea: { name: "asc" } } });
    scores = await db.score.findMany({ where: { paperId: { in: papers.map(p=>p.id) }, learnerId: lId } });
  } catch (e: any) { error = e.message; }
  const scoreMap = new Map(scores.map((s:any)=>[s.paperId,s]));
  const rows = papers.map(p => { const s = scoreMap.get(p.id); const g = s && s.status !== "absent" && s.rawScore != null ? gradeScore(Number(s.rawScore), Number(p.maxScore), DEFAULT_BANDS) : null; return { area: p.learningArea.name, raw: s?.status === "absent" ? "AB" : s?.rawScore == null ? "—" : String(s.rawScore), max: String(p.maxScore), grade: g?.code || (s?.status==="absent"?"AB":"—"), desc: g?.band.descriptor || "—" }; });
  return (
    <main className="min-h-screen bg-bg px-4 py-10"><div className="mx-auto max-w-4xl">
      <div className="mb-4 flex justify-end print:hidden"><PrintButton /></div>
      {error && <div className="mb-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <div className="rounded-2xl border border-border bg-white p-8 shadow-sm print:shadow-none print:border-0">
        <div className="text-center border-b border-border pb-4"><h1 className="text-2xl font-bold text-[#315a65]">{school?.name}</h1><p className="font-semibold mt-2">{exam?.name} — Report</p><p className="text-sm text-muted">{[learner?.surname, learner?.firstName].filter(Boolean).join(" ")} · G{cls?.grade}{cls?.stream}</p></div>
        <table className="mt-6 w-full text-sm border-collapse"><thead><tr className="bg-[#f4f7f8]"><th className="border border-border px-3 py-2 text-left">Learning Area</th><th className="border border-border px-3 py-2">Raw</th><th className="border border-border px-3 py-2">Grade</th><th className="border border-border px-3 py-2">Descriptor</th></tr></thead><tbody>{rows.map((r:any)=><tr key={r.area}><td className="border border-border px-3 py-2">{r.area}</td><td className="border border-border px-3 py-2 text-center">{r.raw}/{r.max}</td><td className="border border-border px-3 py-2 text-center">{r.grade}</td><td className="border border-border px-3 py-2">{r.desc}</td></tr>)}</tbody></table>
      </div>
    </div></main>
  );
}
