"use client";
import { useActionState } from "react";
import { saveCommentsAction, type CommentState } from "./actions";
const init: CommentState = { ok: false };
export function CommentsForm({ examId, classId, learners, commentMap }: { examId: number; classId: number; learners: any[]; commentMap: Record<number, any> }) {
  const [state, action, pending] = useActionState(saveCommentsAction, init);
  return <form action={action} className="mt-6 space-y-4">
    <input type="hidden" name="examId" value={examId} /><input type="hidden" name="classId" value={classId} />
    {state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm text-danger">{state.error}</div>}
    {state.message && <div className="rounded-xl border border-success/20 bg-success/10 p-4 text-sm text-success">{state.message}</div>}
    {learners.map((l:any) => { const c = commentMap[l.id]; return (
      <div key={l.id} className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
        <input type="hidden" name="learnerId" value={l.id} />
        <div className="font-medium">{[l.surname,l.firstName,l.lastName].filter(Boolean).join(" ")}</div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div><label className="mb-1 block text-xs text-muted">Teacher comment</label><textarea name={`teacher_${l.id}`} defaultValue={c?.teacherComment||""} className="w-full rounded-xl border border-border bg-bg/40 p-3 text-sm" rows={2} /></div>
          <div><label className="mb-1 block text-xs text-muted">Principal comment</label><textarea name={`principal_${l.id}`} defaultValue={c?.principalComment||""} className="w-full rounded-xl border border-border bg-bg/40 p-3 text-sm" rows={2} /></div>
        </div>
      </div>
    ); })}
    {!learners.length && <div className="rounded-2xl border border-border bg-surface p-8 text-center text-muted">No learners.</div>}
    {learners.length > 0 && <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending?"Saving...":"Save comments"}</button>}
  </form>;
}
