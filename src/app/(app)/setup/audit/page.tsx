import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const metadata = { title: "Audit Log" };

export default async function AuditPage() {
  const session = await getSession();
  let audits: any[] = []; let error = "";
  try {
    if (session) {
      audits = await db.scoreAudit.findMany({
        where: { score: { paper: { exam: { schoolId: session.schoolId } } } },
        include: { score: { include: { learner: true, paper: { include: { exam: true, learningArea: true } } } }, changedBy: true },
        orderBy: { changedAt: "desc" },
        take: 200,
      });
    }
  } catch (e: any) { error = e.message; }
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Audit Log</h1>
      <p className="mt-2 text-muted">Recent mark changes, including corrections after submission.</p>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
        <table className="w-full min-w-[900px] text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-3 py-3">When</th><th className="px-3 py-3">Learner</th><th className="px-3 py-3">Exam / Area</th><th className="px-3 py-3">Old</th><th className="px-3 py-3">New</th><th className="px-3 py-3">After submit</th><th className="px-3 py-3">By</th></tr></thead>
          <tbody>{audits.map(a => <tr key={a.id} className="border-t border-border"><td className="px-3 py-2 text-muted">{new Date(a.changedAt).toLocaleString()}</td><td className="px-3 py-2">{[a.score.learner.surname,a.score.learner.firstName].filter(Boolean).join(" ")}</td><td className="px-3 py-2 text-muted">{a.score.paper.exam.name} / {a.score.paper.learningArea.code}</td><td className="px-3 py-2">{a.oldLabel}</td><td className="px-3 py-2 font-medium">{a.newLabel}</td><td className="px-3 py-2">{a.afterSubmission ? "Yes" : "No"}</td><td className="px-3 py-2 text-muted">{a.changedBy ? `${a.changedBy.firstName} ${a.changedBy.lastName}`.trim() : "—"}</td></tr>)}{!audits.length && !error && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted">No audit entries yet.</td></tr>}</tbody>
        </table>
      </div>
    </div>
  );
}
