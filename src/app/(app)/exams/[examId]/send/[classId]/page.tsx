import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ProcessForm, QueueForm } from "./SendForms";

export const metadata = { title: "Send Results" };

export default async function SendResultsPage({ params }: { params: Promise<{ examId: string; classId: string }> }) {
  const { examId, classId } = await params;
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
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <div className="mt-6 flex flex-wrap gap-3">
        <QueueForm examId={eId} classId={cId} />
        <ProcessForm examId={eId} classId={cId} />
      </div>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm"><table className="w-full min-w-[700px] text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-4 py-3">Learner</th><th className="px-4 py-3">Guardian</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Status</th></tr></thead><tbody>{messages.map(m=><tr key={m.id} className="border-t border-border"><td className="px-4 py-3">{[m.learner.surname,m.learner.firstName].filter(Boolean).join(" ")}</td><td className="px-4 py-3 text-muted">{m.guardian.name}</td><td className="px-4 py-3 text-muted">{m.toNumber}</td><td className="px-4 py-3 text-muted capitalize">{m.status}</td></tr>)}{!messages.length && <tr><td colSpan={4} className="px-4 py-8 text-center text-muted">No messages queued yet.</td></tr>}</tbody></table></div>
    </div>
  );
}
