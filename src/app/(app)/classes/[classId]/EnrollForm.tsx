"use client";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { enrollLearnerAction, type EnrolState } from "./actions";
const init: EnrolState = { ok: false };
export function EnrollForm({ classGroupId, learners }: { classGroupId: number; learners: any[] }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(enrollLearnerAction, init);
  useEffect(() => { if (state.ok) router.refresh(); }, [state.ok, router]);
  return <form action={action} className="mt-4 space-y-3">
    <input type="hidden" name="classGroupId" value={classGroupId} />
    {state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}
    {state.message && <div className="rounded-xl border border-success/20 bg-success/10 p-3 text-sm text-success">{state.message}</div>}
    <select name="learnerId" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Select learner</option>{learners.map((l) => <option key={l.id} value={l.id}>{[l.surname, l.firstName, l.lastName].filter(Boolean).join(" ")} ({l.admissionNo})</option>)}</select>
    {state.fieldErrors?.learnerId && <p className="text-xs text-danger">{state.fieldErrors.learnerId}</p>}
    <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending?"Enrolling...":"Enroll"}</button>
  </form>;
}
