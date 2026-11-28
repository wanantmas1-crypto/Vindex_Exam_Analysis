"use client";

import { useActionState } from "react";
import { updateExamAction, type ExamEditState } from "./actions";

const initial: ExamEditState = {};

export function EditExamForm({ exam, terms }: { exam: any; terms: any[] }) {
  const [state, action, pending] = useActionState(updateExamAction, initial);
  return (
    <form action={action} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
      <input type="hidden" name="examId" value={exam.id} />
      {state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}
      <div><label className="mb-1.5 block text-sm font-medium">Exam name</label><input name="name" defaultValue={exam.name} required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.name && <p className="mt-1 text-xs text-danger">{state.fieldErrors.name}</p>}</div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="mb-1.5 block text-sm font-medium">Type</label><select name="kind" defaultValue={exam.kind} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="opener">Opener</option><option value="cat">CAT</option><option value="midterm">Midterm</option><option value="endterm">Endterm</option></select></div>
        <div><label className="mb-1.5 block text-sm font-medium">Term</label><select name="termId" defaultValue={exam.termId} required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm">{terms.map((t) => <option key={t.id} value={t.id}>{t.academicYear.year} T{t.number}</option>)}</select>{state.fieldErrors?.termId && <p className="mt-1 text-xs text-danger">{state.fieldErrors.termId}</p>}</div>
      </div>
      <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Saving..." : "Save exam"}</button>
    </form>
  );
}
