"use client";
import { useActionState, useState } from "react";
import { createExamAction, type ExamFormState } from "./actions";

const initial: ExamFormState = {};

export function NewExamForm({ terms, areas }: { terms: any[]; areas: any[] }) {
  const [state, action, pending] = useActionState(createExamAction, initial);
  const [allAreas, setAllAreas] = useState(true);
  return (
    <form action={action} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
      {state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}
      <input type="hidden" name="allAreas" value={allAreas ? "on" : "off"} />
      <div><label className="mb-1.5 block text-sm font-medium">Exam name</label><input name="name" required placeholder="Term 1 Opener" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.name && <p className="mt-1 text-xs text-danger">{state.fieldErrors.name}</p>}</div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="mb-1.5 block text-sm font-medium">Exam type</label><select name="kind" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="opener">Opener</option><option value="cat">CAT</option><option value="midterm">Midterm</option><option value="endterm">Endterm</option></select>{state.fieldErrors?.kind && <p className="mt-1 text-xs text-danger">{state.fieldErrors.kind}</p>}</div>
        <div><label className="mb-1.5 block text-sm font-medium">Term</label><select name="termId" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Select term</option>{terms.map((t: any) => <option key={t.id} value={t.id}>{t.academicYear.year} T{t.number}</option>)}</select>{state.fieldErrors?.termId && <p className="mt-1 text-xs text-danger">{state.fieldErrors.termId}</p>}</div>
      </div>
      <div className="flex items-center gap-2">
        <input id="allAreas" type="checkbox" checked={allAreas} onChange={(e) => setAllAreas(e.target.checked)} className="h-4 w-4" />
        <label htmlFor="allAreas" className="text-sm font-medium">Create papers for all learning areas (recommended)</label>
      </div>
      {!allAreas && (
        <div className="space-y-4 rounded-xl border border-border p-4">
          <p className="text-sm font-medium">Single paper exam</p>
          <div><label className="mb-1.5 block text-sm font-medium">Learning area</label><select name="singleAreaId" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Select area</option>{areas.map((a: any) => <option key={a.id} value={a.id}>{a.name} ({a.code})</option>)}</select></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="mb-1.5 block text-sm font-medium">Maximum score (out of 100)</label><input name="maxScore" type="number" defaultValue="100" min="1" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
            <div><label className="mb-1.5 block text-sm font-medium">Weight (customizable)</label><input name="weight" type="number" step="0.1" defaultValue="1" min="0.1" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
          </div>
        </div>
      )}
      <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Creating..." : "Create exam"}</button>
    </form>
  );
}
