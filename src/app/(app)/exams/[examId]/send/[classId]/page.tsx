import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { processQueuedMessages } from "@/lib/messaging";

export const metadata = { title: "Send Results" };

async function queueMessages(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const examId = Number(formData.get("examId"));
  const classId = Number(formData.get("classId"));
  if (!Number.isFinite(examId) || !Number.isFinite(classId)) redirect("/exams");
  const exam = await db.exam.findFirst({ where: { id: examId, schoolId: session.schoolId } });
  if (!exam) return;
  const cls = await db.classGroup.findFirst({ where: { id: classId, schoolId: session.schoolId }, include: { enrolments: { include: { learner: { include: { guardians: true, primaryGuardian: true } } } } } });
  if (!cls) return;
  for (const e of cls.enrolments) {
    const guardians = e.learner.guardians.length ? e.learner.guardians : (e.learner.primaryGuardian ? [e.learner.primaryGuardian] : []);
    for (const g of guardians) {
      await db.outboundMessage.upsert({
        where: { examId_learnerId_guardianId_channel: { examId, learnerId: e.learner.id, guardianId: g.id, channel: "sms" } },
        update: { body: `Results for ${e.learner.firstName} in ${exam.name} are available on the parent portal.` },
        create: { schoolId: session.schoolId, examId, learnerId: e.learner.id, guardianId: g.id, channel: "sms", toNumber: g.phone, body: `Results for ${e.learner.firstName} in ${exam.name} are available on the parent portal.` },
      });
    }
  }
  redirect(`/exams/${examId}/send/${classId}?queued=1`);
}

async function processMessages(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const examId = Number(formData.get("examId"));
  const classId = Number(formData.get("classId"));
  await processQueuedMessages(100);
  redirect(`/exams/${examId}/send/${classId}?processed=1`);
}

export default async function SendResultsPage({ params, searchParams }: { params: Promise<{ examId: string; classId: string }>; searchParams: Promise<{ queued?: string; processed?: string }> }) {
  const { examId, classId } = await params;
  const { queued, processed } = await searchParams;
  const session = await getSession();
  const eId = Number(examId), cId = Number(classId);
  if (!session) notFound();
  let exam: any, cls: any, messages: any[] = [], error = "";
  try {
    [exam, cls] = await Promise.all([
      db.exam.findFirst({ where: { id: eId, schoolId: session.schoolId } }),
      db.classGroup.findFirst({ where: { id: cId, schoolId: session.schoolId } }),
    ]);
    if (!exam || !cls) notFound();
    messages = await db.outboundMessage.findMany({ where: { examId: eId, schoolId: session.schoolId, learner: { enrolments: { some: { classGroupId: cId } } } }, include: { guardian: true, learner: true }, orderBy: { createdAt: "desc" }, take: 200 });
  } catch (e: any) { error = e.message; }
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Messaging</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Send Results — {exam?.name}</h1>
      <p className="mt-2 text-muted">Grade {cls?.grade} {cls?.stream}. This queues portal notification messages (delivery provider integration can be connected later).</p>
      {queued && <div className="mt-4 rounded-xl border border-success/20 bg-success/10 p-4 text-sm text-success">Messages queued.</div>}
      {processed && <div className="mt-4 rounded-xl border border-success/20 bg-success/10 p-4 text-sm text-success">Queued messages processed.</div>}
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <div className="mt-6 flex flex-wrap gap-3">
        <form action={queueMessages}><input type="hidden" name="examId" value={eId} /><input type="hidden" name="classId" value={cId} /><button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Queue parent notifications</button></form>
        <form action={processMessages}><input type="hidden" name="examId" value={eId} /><input type="hidden" name="classId" value={cId} /><button className="h-11 rounded-xl border border-border bg-surface px-5 text-sm font-semibold hover:bg-surface-alt">Process queue</button></form>
      </div>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm"><table className="w-full min-w-[700px] text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-4 py-3">Learner</th><th className="px-4 py-3">Guardian</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Status</th></tr></thead><tbody>{messages.map(m=><tr key={m.id} className="border-t border-border"><td className="px-4 py-3">{[m.learner.surname,m.learner.firstName].filter(Boolean).join(" ")}</td><td className="px-4 py-3 text-muted">{m.guardian.name}</td><td className="px-4 py-3 text-muted">{m.toNumber}</td><td className="px-4 py-3 text-muted capitalize">{m.status}</td></tr>)}{!messages.length && <tr><td colSpan={4} className="px-4 py-8 text-center text-muted">No messages queued yet.</td></tr>}</tbody></table></div>
    </div>
  );
}
